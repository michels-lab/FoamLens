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
        ["foamlens.scientific.export.preferences.v1"] = "export-preferences",
        [WorkspaceKey] = "workspace",
        ["foamlens.fieldWorkspace.ux.v2"] = "object",
        ["foamlens.sidebar.sections.v1"] = "object",
        ["foamlens.field.viewport.order.v1"] = "array",
        ["foamlens.field.profile.layout.v1"] = "object",
        ["foamlens.field.f2.viewheights.v1"] = "viewport-heights",
        ["foamlens.field.comparison.deck.v1"] = "comparison-deck",
        ["foamlens.field.floating.geometry.v1"] = "floating-geometry",
        ["foamlens.granada.g23.analysis-focus.v1"] = "text",
        ["foamlens.granada.analysis-results-width.v1"] = "width",
        ["foamlens.selection.recipe.v1"] = "object",
        ["foamlens.material.library.v1"] = "array",
        ["foamlens.analysis.category.v1"] = "text",
        ["OpenFOAM_PostPlotter_MichelDuarte_visualDefaults_v1"] = "object"
    };
    // F2 presentation-only CSS geometry; scientific case/field/time never enter here.
    private static readonly HashSet<string> FieldViewportIds = new(StringComparer.Ordinal)
    {
        "fvViewport", "fcViewport", "fcExtra3Viewport", "fcExtra4Viewport", "fcDifferenceViewport"
    };
    private static readonly HashSet<string> FloatAxes = new(StringComparer.Ordinal) { "x", "y", "w", "h", "z" };
    private static bool IsNumber(JsonElement value) =>
        value.ValueKind == JsonValueKind.Number && value.TryGetDouble(out var n) && double.IsFinite(n);
    private static bool HasSchema(JsonElement root, int expected) =>
        root.TryGetProperty("schema", out var s) && s.ValueKind == JsonValueKind.Number &&
        s.TryGetInt32(out var value) && value == expected;
    private static bool F2LayoutShape(JsonElement root, string kind)
    {
        if (kind == "viewport-heights")
            return HasSchema(root, 1) && ObjectProperty(root, "heights") &&
                root.GetProperty("heights").EnumerateObject().All(p => FieldViewportIds.Contains(p.Name) && IsNumber(p.Value));
        if (kind == "comparison-deck")
            return HasSchema(root, 2) &&
                root.TryGetProperty("mode", out var m) && m.ValueKind == JsonValueKind.String &&
                m.GetString() is "auto" or "two" or "row" or "floating" &&
                root.TryGetProperty("height", out var h) && h.ValueKind == JsonValueKind.String &&
                h.GetString() is "individual" or "compact" or "balanced" or "large";
        if (kind != "floating-geometry" || !HasSchema(root, 1) ||
            !ObjectProperty(root, "rects") || !ArrayProperty(root, "minimized")) return false;
        if (!root.GetProperty("minimized").EnumerateArray().All(id =>
            id.ValueKind == JsonValueKind.String && FieldViewportIds.Contains(id.GetString()!))) return false;
        return root.GetProperty("rects").EnumerateObject().All(view =>
            FieldViewportIds.Contains(view.Name) && view.Value.ValueKind == JsonValueKind.Object &&
            view.Value.EnumerateObject().All(axis => FloatAxes.Contains(axis.Name) && IsNumber(axis.Value)) &&
            FloatAxes.All(axis => view.Value.TryGetProperty(axis, out var number) && IsNumber(number)));
    }
    // Saved presentation preferences only: never persist paths, case/field
    // identifiers, physical times or inferred CFD color values here.
    private static bool ExactKeys(JsonElement element, params string[] expected)
    {
        if (element.ValueKind != JsonValueKind.Object) return false;
        var keys = element.EnumerateObject().Select(entry => entry.Name).ToArray();
        return keys.Length == expected.Length &&
            keys.Distinct(StringComparer.Ordinal).Count() == expected.Length &&
            expected.All(key => keys.Contains(key, StringComparer.Ordinal));
    }
    private static bool ExportPreferencesShape(JsonElement root)
    {
        if (!ExactKeys(root, "schema", "video", "frames", "photo") || !HasSchema(root, 1)) return false;
        var video = root.GetProperty("video");
        var frames = root.GetProperty("frames");
        var photo = root.GetProperty("photo");
        if (!ExactKeys(video, "fps", "resolution", "format", "scale", "time", "axes") ||
            !ExactKeys(frames, "dpi", "mode") ||
            !ExactKeys(photo, "longEdge", "background", "dpi", "scale", "time", "axes", "archive")) return false;
        static bool Choice(JsonElement group, string key, params string[] values)
        {
            var value = group.GetProperty(key);
            return value.ValueKind == JsonValueKind.String &&
                values.Contains(value.GetString(), StringComparer.Ordinal);
        }
        return Choice(video, "fps", "24", "30", "60") &&
            Choice(video, "resolution", "1280x720", "1920x1080", "2560x1440", "3840x2160") &&
            Choice(video, "format", "auto", "mp4", "webm", "avi") &&
            new[] { "scale", "time", "axes" }.All(name =>
                video.GetProperty(name).ValueKind is JsonValueKind.True or JsonValueKind.False) &&
            Choice(frames, "dpi", "default", "300", "600") &&
            Choice(frames, "mode", "single", "batches") &&
            photo.GetProperty("longEdge").ValueKind == JsonValueKind.Number &&
            photo.GetProperty("longEdge").TryGetInt32(out var edge) && edge >= 2 && edge <= 16384 &&
            Choice(photo, "background", "white", "black", "transparent") &&
            Choice(photo, "dpi", "default", "300", "600") &&
            new[] { "scale", "time", "axes", "archive" }.All(name =>
                photo.GetProperty(name).ValueKind is JsonValueKind.True or JsonValueKind.False);
    }
    internal sealed record Entry(string Status, string? Token, string? Value);
    private sealed record Envelope(int Schema, string Key, string Token, string? Value, string Sha256);
    private readonly string _root;
    private readonly Action? _beforePrimaryPublish;
    internal NativeWorkspaceMetadata(string root, Action? beforePrimaryPublish = null)
    {
        _root = root;
        _beforePrimaryPublish = beforePrimaryPublish;
    }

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
    // Exactly the same identity rule as workspaceRestorePlan: a real source
    // root is authoritative; name-only references must be unambiguous.
    // Refuse an unrecoverable snapshot before it replaces durable generations.
    private static bool UniqueWorkspaceReferences(JsonElement root)
    {
        var identities = new HashSet<string>(StringComparer.Ordinal);
        var nameCounts = new Dictionary<string, int>(StringComparer.Ordinal);
        var nameFallbacks = new HashSet<string>(StringComparer.Ordinal);
        foreach (var item in root.GetProperty("cases").EnumerateArray())
        {
            var name = item.GetProperty("name").GetString() ?? "";
            var path = item.TryGetProperty("rootPath", out var rootPath) &&
                rootPath.ValueKind == JsonValueKind.String ? rootPath.GetString() ?? "" : "";
            if (string.IsNullOrWhiteSpace(path) && string.IsNullOrWhiteSpace(name)) return false;
            var identity = !string.IsNullOrWhiteSpace(path) ? "root:" + path : "name:" + name;
            if (!identities.Add(identity)) return false;
            if (!string.IsNullOrWhiteSpace(name))
                nameCounts[name] = nameCounts.GetValueOrDefault(name) + 1;
            if (string.IsNullOrWhiteSpace(path)) nameFallbacks.Add(name);
        }
        // A name-only reference will match EVERY same-name loaded case,
        // including rooted cases. Reject it when the name is not unique.
        if (nameFallbacks.Any(name => nameCounts.GetValueOrDefault(name) != 1)) return false;
        var seriesKeys = new HashSet<string>(StringComparer.Ordinal);
        foreach (var item in root.GetProperty("seriesState").EnumerateArray())
        {
            var key = item.GetProperty("key").GetString() ?? "";
            if (string.IsNullOrWhiteSpace(key) || !seriesKeys.Add(key)) return false;
        }
        // Settings-only workspaces contain no scientific source references;
        // they remain valid for explicit import without fabricating case data.
        var ui = root.GetProperty("ui");
        if (ui.TryGetProperty("activeContextCaseRoot", out var active))
        {
            if (active.ValueKind is not (JsonValueKind.String or JsonValueKind.Null)) return false;
            if (active.ValueKind == JsonValueKind.String &&
                !string.IsNullOrWhiteSpace(active.GetString()) &&
                !identities.Contains("root:" + active.GetString())) return false;
        }
        return true;
    }
    private static bool WorkspaceShape(JsonElement root)
    {
        if (!ObjectProperty(root, "ui") || !ObjectProperty(root, "findings") || !ObjectProperty(root, "phaseMomentum") ||
            !ObjectItems(root, "cases", x => TextProperty(x, "name", true) && TextProperty(x, "rootPath")) ||
            !ObjectItems(root, "seriesState", x => TextProperty(x, "key", true))) return false;
        if (!UniqueWorkspaceReferences(root)) return false;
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
            if (kind == "export-preferences") return ExportPreferencesShape(root);
            if (kind is "viewport-heights" or "comparison-deck" or "floating-geometry")
                return root.ValueKind == JsonValueKind.Object && F2LayoutShape(root, kind);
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
            return Kinds.Keys.ToDictionary(k => k, ReadAndEnsureBackup, StringComparer.Ordinal);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            return Kinds.Keys.ToDictionary(k => k, _ => new Entry("unavailable", null, null), StringComparer.Ordinal);
        }
    }
    private static Envelope EnvelopeFor(string key, string token, string? value) =>
        new(1, key, token, value, Hash(key, token, value));

    private static void PublishVerified(string path, string key, Envelope entry)
    {
        var temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            using (var output = new FileStream(temporary, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                JsonSerializer.Serialize(output, entry, Json);
                output.Flush(flushToDisk: true);
            }
            var staged = ReadEnvelope(temporary, key);
            if (staged?.Token != entry.Token || staged.Value != entry.Value)
                throw new InvalidDataException("Workspace metadata write verification failed.");
            // Same-directory publication, never truncate an existing generation.
            File.Move(temporary, path, overwrite: true);
            var published = ReadEnvelope(path, key);
            if (published?.Token != entry.Token || published.Value != entry.Value)
                throw new InvalidDataException("Workspace metadata publication verification failed.");
        }
        finally { if (File.Exists(temporary)) File.Delete(temporary); }
    }

    private static void PreserveDamaged(string path, string key)
    {
        if (ExistsForRecovery(path) && ReadEnvelope(path, key) is null)
            File.Copy(path, path + ".damaged-" + Guid.NewGuid().ToString("N"), overwrite: false);
    }

    private void EnsureBackup(string key, Entry current)
    {
        var previousPath = FileFor(key) + ".previous";
        var previous = ReadEnvelope(previousPath, key);
        // A durable explicit deletion must not resurrect earlier data if the
        // primary becomes corrupt. Seed legacy single-copy stores on startup.
        if (previous is not null && (current.Value is not null || previous.Value is null)) return;
        PreserveDamaged(previousPath, key);
        PublishVerified(previousPath, key, EnvelopeFor(key, current.Token!, current.Value));
    }

    private Entry ReadAndEnsureBackup(string key)
    {
        var current = ReadLocked(key);
        if (current.Status == "current")
        {
            try { EnsureBackup(key, current); }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                // Preserve the verified primary, but do not acknowledge a
                // durable two-copy store when the backup cannot be repaired.
                // Keep the verified native value independently exportable
                // even when no second generation can be written.
                return new("unavailable", current.Token, current.Value);
            }
        }
        return current;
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
        if (old.Status == "current" && old.Value == value)
        {
            EnsureBackup(key, old);
            return old;
        }
        var token = Guid.NewGuid().ToString("N");
        var next = EnvelopeFor(key, token, value);
        var path = FileFor(key);
        var previousPath = path + ".previous";
        // Preserve invalid originals before modifying either slot. For a
        // normal update, reconstruct the last verified generation, rather
        // than rotating unverified primary bytes into the backup.
        if (repair || old.Status == "recovered") PreserveDamaged(path, key);
        PreserveDamaged(previousPath, key);
        if (value is null || old.Status is "missing" or "corrupt")
            PublishVerified(previousPath, key, next);
        else if (old.Status == "current")
            PublishVerified(previousPath, key, EnvelopeFor(key, old.Token!, old.Value));
        // A recovered previous generation is already verified and retained.
        // If publication is interrupted here the old primary or its verified
        // backup is still present; initial writes recover the staged backup.
        _beforePrimaryPublish?.Invoke();
        PublishVerified(path, key, next);
        return new("current", token, value);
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
            var primary = store.FileFor(key);
            var previous = primary + ".previous";
            if (ReadEnvelope(previous, key)?.Token != a.Token)
                throw new Exception("Initial write has no independently verified backup");
            File.WriteAllText(primary, "corrupt first generation");
            if (store.ReadAll()[key] is not { Status: "recovered", Value: first })
                throw new Exception("First generation did not survive primary corruption");
            a = store.Write(key, a.Token, first);
            File.Delete(previous);
            if (store.ReadAll()[key].Value != first || ReadEnvelope(previous, key)?.Token != a.Token)
                throw new Exception("Legacy single-copy store did not seed a backup");
            // Interrupted normal promotion must not rotate damaged bytes or
            // lose the last acknowledged value.
            var interrupted = new NativeWorkspaceMetadata(Path.Combine(root, "WorkspaceMetadata"),
                () => throw new IOException("synthetic interrupted publication"));
            try { interrupted.Write(key, a.Token, second); throw new Exception("Interrupted publication acknowledged"); }
            catch (IOException) { }
            if (store.ReadAll()[key].Value != first || ReadEnvelope(previous, key)?.Value != first)
                throw new Exception("Interrupted normal publication lost last-good metadata");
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
            File.WriteAllText(primary, "corrupt tombstone");
            if (store.ReadAll()[key] is not { Status: "recovered", Value: null })
                throw new Exception("Corrupt primary resurrected explicitly removed metadata");
            removed = store.Write(key, removed.Token, null);
            File.WriteAllText(store.FileFor(key), "corrupt");
            File.WriteAllText(store.FileFor(key) + ".previous", "corrupt");
            if (store.ReadAll()[key].Status != "corrupt") throw new Exception("Double corruption hidden");
            try { store.Write(key, null, first); throw new Exception("Corrupt metadata overwritten"); } catch (InvalidDataException) { }
            var damagedBeforeRepair = Directory.EnumerateFiles(Path.GetDirectoryName(primary)!, "*.damaged-*").Count();
            var repaired = store.Write(key, null, second, repair: true);
            if (store.ReadAll()[key].Value != second || repaired.Status != "current" ||
                ReadEnvelope(previous, key)?.Token != repaired.Token ||
                Directory.EnumerateFiles(Path.GetDirectoryName(store.FileFor(key))!, "*.damaged-*").Count() != damagedBeforeRepair + 2)
                throw new Exception("Explicit repair failed to preserve damaged generations");
            try { store.Write(key, repaired.Token, first, repair: true); throw new Exception("Repair replaced verified data"); } catch (InvalidOperationException) { }
            if (Valid(WorkspaceKey, "{\"format\":\"FoamLens Workspace\",\"schemaVersion\":2,\"ui\":{},\"cases\":[null],\"seriesState\":[],\"findings\":{\"pinned\":[],\"dismissed\":[]},\"phaseMomentum\":{}}"))
                throw new Exception("Invalid nested workspace accepted");
            // An invalid export preset must not replace a verified generation
            // or smuggle case data, arbitrary paths and synthetic time values.
            const string prefsKey = "foamlens.scientific.export.preferences.v1";
            const string prefsGood = """{"schema":1,"video":{"fps":"30","resolution":"1920x1080","format":"auto","scale":true,"time":true,"axes":false},"frames":{"dpi":"300","mode":"batches"},"photo":{"longEdge":7680,"background":"transparent","dpi":"600","scale":true,"time":true,"axes":true,"archive":true}}""";
            var prefsGeneration = store.Write(prefsKey, null, prefsGood);
            // Video fallback is a valid durable preference, not corrupted
            // metadata that should silently revert to the previous codec.
            var prefsAvi = prefsGood.Replace("\"format\":\"auto\"", "\"format\":\"avi\"");
            if (!Valid(prefsKey, prefsAvi))
                throw new Exception("Native video AVI preference was rejected");
            prefsGeneration = store.Write(prefsKey, prefsGeneration.Token, prefsAvi);
            if (store.ReadAll()[prefsKey].Value != prefsAvi)
                throw new Exception("Native video AVI preference did not persist");
            prefsGeneration = store.Write(prefsKey, prefsGeneration.Token, prefsGood);
            foreach (var bad in new[]
            {
                prefsGood.Replace("\"fps\":\"30\"", "\"fps\":\"0\""),
                prefsGood.Replace("\"dpi\":\"300\"", "\"dpi\":\"1200\""),
                prefsGood.Replace("\"scale\":true", "\"scale\":\"true\""),
                prefsGood.Replace("\"schema\":1", "\"schema\":2"),
                prefsGood.Replace("\"mode\":\"batches\"", "\"mode\":\"other\""),
                prefsGood.Replace("\"longEdge\":7680", "\"longEdge\":0"),
                prefsGood.Replace("\"longEdge\":7680", "\"longEdge\":200000"),
                prefsGood.Replace("\"background\":\"transparent\"", "\"background\":\"invalid\""),
                prefsGood.Replace("\"format\":\"auto\"", "\"format\":\"flv\""),
                prefsGood.Replace("\"archive\":true", "\"archive\":\"yes\""),
                prefsGood.Replace("\"mode\":\"batches\"", "\"mode\":\"batches\",\"caseRoot\":\"private/source\"")
            })
            {
                if (Valid(prefsKey, bad)) throw new Exception("Unsafe scientific export preset accepted");
                try { store.Write(prefsKey, prefsGeneration.Token, bad); throw new Exception("Unsafe export preset replaced original"); }
                catch (InvalidDataException) { }
                if (store.ReadAll()[prefsKey].Value != prefsGood)
                    throw new Exception("Rejected scientific export preset lost previous verified value");
            }
            Directory.CreateDirectory(Path.Combine(root, "ExportWebView2"));
            File.WriteAllText(Path.Combine(root, "ExportWebView2", "cache-only"), "discard");
            Directory.Delete(Path.Combine(root, "ExportWebView2"), true);
            if (store.ReadAll()[prefsKey].Value != prefsGood)
                throw new Exception("Cache removal destroyed scientific export settings");
            var nativePrefsPrimary = store.FileFor(prefsKey);
            File.WriteAllText(nativePrefsPrimary, "synthetic-corrupt");
            if (store.ReadAll()[prefsKey] is not { Status: "recovered", Value: prefsGood })
                throw new Exception("Scientific export preferences did not survive corrupt primary");
            prefsGeneration = store.Write(prefsKey, store.ReadAll()[prefsKey].Token, prefsGood);
            if (store.ReadAll()[prefsKey].Status != "current")
                throw new Exception("Verified scientific export preferences did not repair");
            // Invalid identities must never replace the last verified
            // workspace, including same-name cases on different roots.
            const string workspaceGood = """{"format":"FoamLens Workspace","schemaVersion":2,"ui":{"activeContextCaseRoot":"case/A"},"cases":[{"name":"sample","rootPath":"case/A"},{"name":"sample","rootPath":"case/B"}],"seriesState":[{"key":"T|A"},{"key":"T|B"}],"findings":{"pinned":[],"dismissed":[]},"phaseMomentum":{}}""";
            if (!Valid(WorkspaceKey, workspaceGood)) throw new Exception("Two original same-name case roots must remain recoverable");
            const string settingsOnly = """{"format":"FoamLens Workspace","schemaVersion":2,"ui":{},"cases":[],"seriesState":[],"findings":{"pinned":[],"dismissed":[]},"phaseMomentum":{}}""";
            if (!Valid(WorkspaceKey, settingsOnly)) throw new Exception("Legitimate settings-only workspace rejected");
            var workspaceRecord = store.Write(WorkspaceKey, null, workspaceGood);
            foreach (var bad in new[]
            {
                workspaceGood.Replace("case/B", "case/A"),
                workspaceGood.Replace("T|B", "T|A"),
                workspaceGood.Replace("\"rootPath\":\"case/B\"", "\"rootPath\":\"\""),
                """{"format":"FoamLens Workspace","schemaVersion":2,"ui":{"activeContextCaseRoot":"case/missing"},"cases":[{"name":"sample","rootPath":"case/A"},{"name":"sample","rootPath":"case/B"}],"seriesState":[{"key":"T|A"},{"key":"T|B"}],"findings":{"pinned":[],"dismissed":[]},"phaseMomentum":{}}""",
            })
            {
                if (Valid(WorkspaceKey, bad)) throw new Exception("Ambiguous/orphan workspace reference accepted");
                try { store.Write(WorkspaceKey, workspaceRecord.Token, bad); throw new Exception("Invalid snapshot replaced original"); }
                catch (InvalidDataException) { }
                if (store.ReadAll()[WorkspaceKey].Value != workspaceGood) throw new Exception("Validated snapshot was overwritten");
            }
            // Failure before first primary publish leaves a verified recovery
            // copy; failure to publish a backup cannot acknowledge a write.
            const string freshKey = "foamlens.fieldWorkspace.ux.v2";
            try { interrupted.Write(freshKey, null, "{}"); throw new Exception("Interrupted seed acknowledged"); }
            catch (IOException) { }
            if (store.ReadAll()[freshKey] is not { Status: "recovered", Value: "{}" })
                throw new Exception("Interrupted first publication lost staged backup");
            var deniedPath = store.FileFor("foamlens.sidebar.sections.v1") + ".previous";
            Directory.CreateDirectory(deniedPath);
            try { store.Write("foamlens.sidebar.sections.v1", null, "{}", repair: true); throw new Exception("Backup publication failure acknowledged"); }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { }
            if (File.Exists(store.FileFor("foamlens.sidebar.sections.v1")))
                throw new Exception("Primary published without a verified backup");
            const string blockedKey = "foamlens.field.profile.layout.v1";
            var safe = store.Write(blockedKey, null, "{}");
            var blockedBackup = store.FileFor(blockedKey) + ".previous";
            File.Delete(blockedBackup);
            Directory.CreateDirectory(blockedBackup);
            if (store.ReadAll()[blockedKey] is not { Status: "unavailable", Value: "{}" } blocked ||
                blocked.Token != safe.Token || ReadEnvelope(store.FileFor(blockedKey), blockedKey)?.Token != safe.Token)
                throw new Exception("Backup failure concealed verified primary or lost its exportable data");
            // Native two-generation recovery and a disposable WebView2 profile loss.
            var layouts = new (string Key, string Good, string Bad)[]
            {
                ("foamlens.field.f2.viewheights.v1", "{\"schema\":1,\"heights\":{\"fvViewport\":470,\"fcViewport\":560,\"fcDifferenceViewport\":400}}", "{\"schema\":1,\"heights\":{\"fvViewport\":\"bad\"}}"),
                ("foamlens.field.comparison.deck.v1", "{\"schema\":2,\"mode\":\"floating\",\"height\":\"individual\"}", "{\"schema\":2,\"mode\":\"unknown\",\"height\":\"balanced\"}"),
                ("foamlens.field.floating.geometry.v1", "{\"schema\":1,\"rects\":{\"fvViewport\":{\"x\":10,\"y\":20,\"w\":590,\"h\":520,\"z\":2}},\"minimized\":[\"fvViewport\"]}", "{\"schema\":1,\"rects\":{\"fvViewport\":{\"x\":\"bad\",\"y\":20,\"w\":590,\"h\":520,\"z\":2}},\"minimized\":[]}")
            };
            foreach (var layout in layouts)
            {
                if (!Valid(layout.Key, layout.Good) || Valid(layout.Key, layout.Bad))
                    throw new Exception("Invalid F2 layout validator: " + layout.Key);
                var initial = store.Write(layout.Key, null, layout.Good);
                if (store.ReadAll()[layout.Key].Value != layout.Good ||
                    ReadEnvelope(store.FileFor(layout.Key) + ".previous", layout.Key)?.Value != layout.Good)
                    throw new Exception("F2 native two-copy publication failed: " + layout.Key);
                File.WriteAllText(store.FileFor(layout.Key), "synthetic damaged F2 geometry");
                if (store.ReadAll()[layout.Key] is not { Status: "recovered", Value: var recoveredLayout } ||
                    recoveredLayout != layout.Good)
                    throw new Exception("F2 native recovery failed: " + layout.Key);
                store.Write(layout.Key, initial.Token, layout.Good);
                if (store.ReadAll()[layout.Key] is not { Status: "current", Value: var restored } ||
                    restored != layout.Good)
                    throw new Exception("F2 native CAS repair failed: " + layout.Key);
            }
            Directory.CreateDirectory(Path.Combine(root, "WebView2"));
            File.WriteAllText(Path.Combine(root, "WebView2", "synthetic-layout-cache"), "disposable");
            Directory.Delete(Path.Combine(root, "WebView2"), true);
            foreach (var layout in layouts)
                if (store.ReadAll()[layout.Key].Value != layout.Good)
                    throw new Exception("Profile cleanup removed F2 geometry: " + layout.Key);
            Console.WriteLine("Native F2 layout recovery PASS (A-D heights, comparison deck, floating geometry, damaged generation, WebView2 cleanup).");
            Console.WriteLine("Workspace metadata native self-test PASS (generations, CAS, profile deletion, corruption, tombstone, first-write recovery, legacy seed, interrupted promotion).");
        }
        finally { if (Directory.Exists(root)) Directory.Delete(root, true); }
    }
}
