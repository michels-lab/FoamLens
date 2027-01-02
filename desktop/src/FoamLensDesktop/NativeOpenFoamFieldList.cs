using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace FoamLensDesktop;

// The native bridge must certify exactly the same primitive field list as the
// JS streaming parser. A declared count is not proof of a complete list.
internal sealed class NativeOpenFoamFieldList(string kind, int declaredCount)
{
    private static readonly Regex NumberToken = new(@"^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$", RegexOptions.CultureInvariant);
    private static readonly Regex Tokens = new(@"\(|\)|;|[^\s();]+", RegexOptions.CultureInvariant);
    private readonly int expected = kind switch { "scalar" or "sphericalTensor" => 1, "vector" => 3, "symmTensor" => 6, "tensor" => 9, _ => 0 };
    private List<double>? tuple;
    private bool comment, awaitSemicolon;
    public List<double> Scalars { get; } = [];
    public List<double[]> Components { get; } = [];
    public int Count => kind == "scalar" ? Scalars.Count : Components.Count;
    public bool Closed { get; private set; }
    public string? Error { get; private set; }
    public bool Done => Closed || Error != null;
    public static bool TryNumber(string raw, out double number)
    {
        number = 0;
        return NumberToken.IsMatch(raw) && double.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out number) && double.IsFinite(number);
    }
    private void Append(double[] values)
    {
        if (Count >= declaredCount) { Error = "excess-field-values"; return; }
        if (kind == "scalar") Scalars.Add(values[0]); else Components.Add(values);
    }
    public void Consume(string raw)
    {
        if (Done) return;
        if (expected == 0 || declaredCount < 0) { Error = "unsupported-field-class-or-count"; return; }
        var line = new StringBuilder(raw.Length);
        for (int i = 0; i < raw.Length; i++)
        {
            bool pair = i + 1 < raw.Length;
            if (comment) { if (pair && raw[i] == '*' && raw[i+1] == '/') { comment = false; i++; } continue; }
            if (pair && raw[i] == '/' && raw[i+1] == '/') break;
            if (pair && raw[i] == '/' && raw[i+1] == '*') { comment = true; line.Append(' '); i++; continue; }
            line.Append(raw[i]);
        }
        foreach (Match match in Tokens.Matches(line.ToString()))
        {
            var token = match.Value;
            if (awaitSemicolon)
            {
                if (token != ";") Error = "missing-list-semicolon";
                else if (Count != declaredCount) Error = "cell-count-mismatch";
                else Closed = true;
                return;
            }
            if (tuple != null)
            {
                if (token == ")")
                {
                    if (tuple.Count != expected) Error = "invalid-field-tuple";
                    else Append(tuple.ToArray());
                    tuple = null;
                }
                else if (!TryNumber(token, out var part) || tuple.Count >= expected) Error = "invalid-field-tuple";
                else tuple.Add(part);
            }
            else if (token == ")") awaitSemicolon = true;
            else if (token == "(" && kind != "scalar") tuple = new List<double>(expected);
            else if (kind is not ("scalar" or "sphericalTensor") || !TryNumber(token, out var value)) Error = "invalid-field-token";
            else if (kind == "scalar")
            {
                if (Count >= declaredCount) Error = "excess-field-values"; else Scalars.Add(value);
            }
            else Append([value]);
            if (Done) return;
        }
    }

    internal static void SelfTest()
    {
        static NativeOpenFoamFieldList Feed(string kind, int count, params string[] lines)
        {
            var list = new NativeOpenFoamFieldList(kind,count);
            foreach (var line in lines) list.Consume(line);
            return list;
        }
        static void Require(bool valid) { if (!valid) throw new InvalidOperationException("Native OpenFOAM exact list self-test failed"); }
        var scalar = Feed("scalar",3,"1 /* hidden 900", " */ -2 3e2",")","; boundaryField {}");
        Require(scalar.Closed && scalar.Error == null && scalar.Scalars.SequenceEqual(new double[]{1,-2,300}));
        var tensor = Feed("vector",2,"(1 2", "3) (4 5 6) // ignored",");");
        Require(tensor.Closed && tensor.Components[1].SequenceEqual(new double[]{4,5,6}));
        Require(!Feed("scalar",2,"1 2").Closed);
        Require(Feed("scalar",2,"1 2 3 );").Error=="excess-field-values");
        Require(Feed("scalar",2,"1 );").Error=="cell-count-mismatch");
        Require(Feed("scalar",1,"1 ) boundaryField").Error=="missing-list-semicolon");
        Require(Feed("scalar",1,"NaN );").Error=="invalid-field-token");
        Require(Feed("scalar",1,"1e999 );").Error=="invalid-field-token");
        Require(Feed("vector",1,"(1 missing 2) );").Error=="invalid-field-tuple");
        Require(Feed("vector",1,"(1 2) );").Error=="invalid-field-tuple");
        Require(Feed("scalar",1,"12oops );").Error=="invalid-field-token");
        var large = new NativeOpenFoamFieldList("scalar",220000);
        for (int i=0;i<220000;i++) large.Consume(i.ToString(CultureInfo.InvariantCulture));
        Require(!large.Done && large.Count==220000);
        large.Consume(");");Require(large.Closed && large.Scalars[^1]==219999);
    }
}
