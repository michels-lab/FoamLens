using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace FoamLensDesktop;

// Only explicitly owned metadata, never a recursive cache/profile backup or
// arbitrary source path. Each key has independent checksum-validated generations.
internal sealed class NativeWorkspaceMetadata
{
    internal const string WorkspaceKey = "foamlens.workspace.recovery.v1";
    internal const int MaxValueChars = 4 * 1024 * 1024;
    private const int MaxEnvelopeBytes = 28 * 1024 * 1024;
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private static readonly Dictionary<string, string> Kinds = new(StringComparer.Ordinal)
    {
        ["foamlens.session.v1"] = "session",
        [WorkspaceKey] = "workspace",
        ["foamlens.fieldWorkspace.ux.v2"] = "object",
        ["foamlens.sidebar.sections.v1"] = "object",
        ["foamlens.field.viewport.order.v1"] = "array",
        ["foamlens.field.profile.layout.v1"] = "object",
        ["foamlens.granada.g23.analysis-focus.v1"] = "text",
        ["foamlens.granada.analysis-results-width.v1"] = "width",
        ["foamlens.selection.recipe.v1"] = "object",
        ["foamlens.material.library.v1"] = "array",
        ["foamlens.analysis.category.v1"] = "text",
        ["OpenFOAM_PostPlotter_MichelDuarte_visualDefaults_v1"] = "object"
    };
    internal sealed record Entry(string Status, string? Token, string? Value);
    private sealed record Envelope(int Schema, string Key, string Token, string? Value, string Sha256);
    private readonly string _root;
    internal NativeWorkspaceMetadata(string root) => _root = root;

    private static bool ObjectProperty(JsonElement root, string name) =>
        root.TryGetProperty(name, out var x) && x.ValueKind == JsonValueKind.Object;
    private static bool ArrayProperty(JsonElement root, string name) =>
        root.TryGetProperty(name, out var x) && x.ValueKind == JsonValueKind.Array;
    private static bool TextProperty(JsonElement root, string name, bool required = false)
    {
        if (!root.TryGetProperty(name, out var value)) return !required;
        return value.ValueKind == JsonValueKind.String || (!required && value.ValueKind == JsonValueKind.Null);
    }
    private static bool ObjectItems(JsonElement root, string name, Func<JsonElement, bool> valid) =>
        ArrayProperty(root, name) && root.GetProperty(name).EnumerateArray().All(x => x.ValueKind == JsonValueKind.Object && valid(x));
    private static bool TextItems(JsonElement root, string name) =>
        ArrayProperty(root, name) && root.GetProperty(name).EnumerateArray().All(x => x.ValueKind == JsonValueKind.String);
    private static bool WorkspaceShape(JsonElement root)
    {
        if (!ObjectProperty(root, "ui") || !ObjectProperty(root, "findings") || !ObjectProperty(root, "phaseMomentum") ||
            !ObjectItems(root, "cases", x => TextProperty(x, "name", true) && TextProperty(x, "rootPath")) ||
            !ObjectItems(root, "seriesState", x => TextProperty(x, "key", true))) return false;
        var findings = root.GetProperty("findings");
        if (!TextItems(findings, "pinned") || !TextItems(findings, "dismissed")) return false;
        var phase = root.GetProperty("phaseMomentum");
        if (phase.TryGetProperty("mappings", out var mappings) &&
            (mappings.ValueKind != JsonValueKind.Array || !mappings.EnumerateArray().All(x =>
                x.ValueKind == JsonValueKind.Array && x.GetArrayLength() == 2 &&
                x[0].ValueKind == JsonValueKind.String && x[1].ValueKind == JsonValueKind.Object))) return false;
        return !phase.TryGetProperty("userObservations", out var notes) ||
            (notes.ValueKind == JsonValueKind.Array && notes.EnumerateArray().All(x => x.ValueKind == JsonValueKind.Object));
    }
    internal static bool Valid(string key, string? value)
    {
        if (!Kinds.TryGetValue(key, out var kind)) return false;
        if (value is null) return true;
        if (value.Length > MaxValueChars) return false;
        if (kind == "text") return value.Length is > 0 and <= 256 && !value.Any(char.IsControl);
        if (kind == "width") return double.TryParse(value, System.Globalization.NumberStyles.Float,
            System.Globalization.CultureInfo.InvariantCulture, out var width) && double.IsFinite(width) && width >= 0 && width <= 100000;
        try
        {
            using var doc = JsonDocument.Parse(value);
            var root = doc.RootElement;
            if (kind == "array") return root.ValueKind == JsonValueKind.Array;
            if (root.ValueKind != JsonValueKind.Object) return false;
            if (kind == "session") return root.TryGetProperty("schema", out var schema) &&
                schema.ValueKind == JsonValueKind.Number && schema.TryGetInt32(out var version) && version == 1;
            if (kind == "workspace") return root.TryGetProperty("format", out var format) &&
                format.ValueKind == JsonValueKind.String && format.GetString() == "FoamLens Workspace" &&
                root.TryGetProperty("schemaVersion", out var sv) && sv.ValueKind == JsonValueKind.Number &&
                sv.TryGetInt32(out var v) && v == 2 && WorkspaceShape(root);
            return true;
        }
        catch (JsonException) { return false; }
    }
    private string FileFor(string key) => Path.Combine(_root, Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key))) + ".json");
    private static string Hash(string key, string token, string? value) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new { key, token, value }, Json))));
    private static Envelope? ReadEnvelope(string path, string key)
    {
        try
        {
            var info = new FileInfo(path);
            if (!info.Exists || info.Length <= 0 || info.Length > MaxEnvelopeBytes) return null;
            using var input = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
            if (input.Length > MaxEnvelopeBytes) return null;
            var e = JsonSerializer.Deserialize<Envelope>(input, Json);
            if (e is null || e.Schema != 1 || e.Key != key || !Guid.TryParseExact(e.Token, "N", out _) ||
                !Valid(key, e.Value) || !string.Equals(e.Sha256, Hash(key, e.Token, e.Value), StringComparison.Ordinal))
                return null;
            return e;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException) { return null; }
    }
    private FileStream Lock()
    {
        Directory.CreateDirectory(_root);
        for (int i = 0; ; i++)
        {
            try { return new FileStream(Path.Combine(_root, ".lock"), FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None); }
            catch (IOException) when (i < 15) { Thread.Sleep(10); }
        }
    }
    private static bool ExistsForRecovery(string path)
    {
        // File.Exists swallows access errors; inaccessible is not missing.
        try { _ = File.GetAttributes(path); return true; }
        catch (FileNotFoundException) { return false; }
        catch (DirectoryNotFoundException) { return false; }
    }
    private Entry ReadLocked(string key)
    {
        var path = FileFor(key);
        var current = ReadEnvelope(path, key);
        if (current is not null) return new("current", current.Token, current.Value);
        var previous = ReadEnvelope(path + ".previous", key);
        if (previous is not null) return new("recovered", previous.Token, previous.Value);
        return ExistsForRecovery(path) || ExistsForRecovery(path + ".previous") ? new("corrupt", null, null) : new("missing", null, null);
    }
    internal Dictionary<string, Entry> ReadAll()
    {
        try
        {
            using var held = Lock();
            return Kinds.Keys.ToDictionary(k => k, ReadLocked, StringComparer.Ordinal);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            return Kinds.Keys.ToDictionary(k => k, _ => new Entry("unavailable", null, null), StringComparer.Ordinal);
        }
    }
    internal Entry Write(string key, string? expected, string? value, bool repair = false)
    {
        if (!Valid(key, value)) throw new InvalidDataException("Unsupported or invalid workspace metadata.");
        using var held = Lock();
        var old = ReadLocked(key);
        if (repair && (old.Status != "corrupt" || expected is not null || value is null))
            throw new InvalidOperationException("Only explicitly selected valid metadata can repair a store with no verified generation.");
        if (!repair && (old.Status is "corrupt" or "unavailable"))
            throw new InvalidDataException("Workspace metadata has no verified generation.");
        if (!string.Equals(old.Token, expected, StringComparison.Ordinal))
            throw new InvalidOperationException("Workspace metadata changed in another window.");
        if (old.Status == "current" && old.Value == value) return old;
        var token = Guid.NewGuid().ToString("N");
        var e = new Envelope(1, key, token, value, Hash(key, token, value));
        var path = FileFor(key);
        var temporary = path + "." + token + ".tmp";
        try
        {
            using (var output = new FileStream(temporary, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                JsonSerializer.Serialize(output, e, Json);
                output.Flush(flushToDisk: true);
            }
            if (ReadEnvelope(temporary, key)?.Token != token) throw new InvalidDataException("Workspace metadata write verification failed.");
            // Explicit repair retains both damaged files before publishing a new
            // validated generation. Never overwrite them in place or remove them.
            if (repair)
            {
                foreach (var damaged in new[] { path, path + ".previous" })
                    if (File.Exists(damaged)) File.Copy(damaged, damaged + ".damaged-" + token, overwrite: false);
            }
            // Never overwrite the valid previous generation with corrupt current bytes.
            if (old.Status == "current") File.Replace(temporary, path, path + ".previous");
            else File.Move(temporary, path, overwrite: true);
            return new("current", token, value);
        }
        finally { if (File.Exists(temporary)) File.Delete(temporary); }
    }
    internal static void SelfTest()
    {
        var root = Path.Combine(Path.GetTempPath(), "FoamLens-metadata-test-" + Guid.NewGuid().ToString("N"));
        try
        {
            var store = new NativeWorkspaceMetadata(Path.Combine(root, "WorkspaceMetadata"));
            const string key = "foamlens.session.v1";
            const string first = "{\"schema\":1,\"activeMode\":\"field\"}";
            const string second = "{\"schema\":1,\"activeMode\":\"data\"}";
            if (store.ReadAll()[key].Status != "missing") throw new Exception("Fresh metadata not missing");
            var a = store.Write(key, null, first);
            var b = store.Write(key, a.Token, second);
            if (store.ReadAll()[key].Value != second || b.Token == a.Token) throw new Exception("Latest generation missing");
            try { store.Write(key, a.Token, first); throw new Exception("Stale write accepted"); } catch (InvalidOperationException) { }
            try { store.Write("../case", null, "{}"); throw new Exception("Arbitrary key accepted"); } catch (InvalidDataException) { }
            try { store.Write(key, b.Token, "{\"schema\":2}"); throw new Exception("Invalid schema accepted"); } catch (InvalidDataException) { }
            Directory.CreateDirectory(Path.Combine(root, "WebView2"));
            File.WriteAllText(Path.Combine(root, "WebView2", "synthetic-cache"), "cache");
            Directory.Delete(Path.Combine(root, "WebView2"), true);
            if (store.ReadAll()[key].Value != second) throw new Exception("Profile removal lost metadata");
            File.WriteAllText(store.FileFor(key), "corrupt");
            var recovered = store.ReadAll()[key];
            if (recovered.Status != "recovered" || recovered.Value != first) throw new Exception("Previous generation not recovered");
            var fixedEntry = store.Write(key, recovered.Token, first);
            if (store.ReadAll()[key].Status != "current") throw new Exception("Recovered generation not repaired");
            var removed = store.Write(key, fixedEntry.Token, null);
            if (store.ReadAll()[key].Value is not null || store.ReadAll()[key].Token != removed.Token) throw new Exception("Removal not durable");
            File.WriteAllText(store.FileFor(key), "corrupt");
            File.WriteAllText(store.FileFor(key) + ".previous", "corrupt");
            if (store.ReadAll()[key].Status != "corrupt") throw new Exception("Double corruption hidden");
            try { store.Write(key, null, first); throw new Exception("Corrupt metadata overwritten"); } catch (InvalidDataException) { }
            var repaired = store.Write(key, null, second, repair: true);
            if (store.ReadAll()[key].Value != second || repaired.Status != "current" ||
                Directory.EnumerateFiles(Path.GetDirectoryName(store.FileFor(key))!, "*.damaged-*").Count() != 2)
                throw new Exception("Explicit repair failed to preserve damaged generations");
            try { store.Write(key, repaired.Token, first, repair: true); throw new Exception("Repair replaced verified data"); } catch (InvalidOperationException) { }
            if (Valid(WorkspaceKey, "{\"format\":\"FoamLens Workspace\",\"schemaVersion\":2,\"ui\":{},\"cases\":[null],\"seriesState\":[],\"findings\":{\"pinned\":[],\"dismissed\":[]},\"phaseMomentum\":{}}"))
                throw new Exception("Invalid nested workspace accepted");
            Console.WriteLine("Workspace metadata native self-test PASS (generations, CAS, profile deletion, corruption, tombstone).");
        }
        finally { if (Directory.Exists(root)) Directory.Delete(root, true); }
    }
}
