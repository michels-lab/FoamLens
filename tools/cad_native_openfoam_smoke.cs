// Linux CI fixture runner: invokes the exact production shell program and
// dictionary builders, not a second handwritten mesh implementation.
// Windows/WSL transport is intentionally outside this test.
using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using FoamLensDesktop;

var output=Path.GetFullPath(args[0]);
var version=args[1];
var suite=args.Length>2?args[2]:"all";
if(suite is not ("all" or "core" or "snappy"))throw new ArgumentException("Invalid suite");
if(version is not ("13" or "14"))throw new ArgumentException("version");
Directory.CreateDirectory(output);
if(suite!="snappy"){
    var probe=await NativeCadSurfaceCheck.RunProcessAsync("/bin/bash",output,new[]{"-lc",NativeCartesianMesh.ProbeScript(),"foamlens-wsl-probe","unused",version},TimeSpan.FromSeconds(30),CancellationToken.None);
    File.WriteAllText(Path.Combine(output,"environment-preflight.log"),probe.Stdout+"\n"+probe.Stderr);
    var parsed=NativeCartesianMesh.ParsePreflight(probe,version);
    NativeCartesianMesh.RequireTools(parsed,"blockMesh",true);NativeCartesianMesh.RequireTools(parsed,"gmshToFoam",true);NativeCartesianMesh.RequireTools(parsed,"surfaceCheck");
    if(Directory.Exists(Path.Combine(output,"constant"))||Directory.Exists(Path.Combine(output,"system")))throw new InvalidOperationException("Preflight wrote case staging directories.");
    Console.WriteLine("PASS native Foundation environment preflight "+version);
}
var patches=new[]{"xMin","xMax","yMin","yMax","zMin","zMax"};
object Axis(double[] p,int[] n)=>new{points=p,counts=n,grading=n.Select(_=>1).ToArray()};
var axes=new[]{Axis(new[]{0.0,0.5,1.0},new[]{4,4}),Axis(new[]{0.0,1.0},new[]{8}),Axis(new[]{0.0,1.0},new[]{8})};
var zones=new[]{new{ijk=new[]{0,0,0},name="metal"},new{ijk=new[]{1,0,0},name="mold"}};
const string control="FoamFile { version 2.0; format ascii; class dictionary; object controlDict; }\napplication blockMesh; startFrom startTime; startTime 0; stopAt endTime; endTime 1; deltaT 1; writeControl timeStep; writeInterval 1; writeFormat ascii; writePrecision 12; writeCompression off; timeFormat general; timePrecision 6; runTimeModifiable false;\n";
var originalSnappyRequests=new Dictionary<string,JsonElement>(StringComparer.Ordinal);
var originalStrictNames=new HashSet<string>(new[]{"snappy","snappy-multi","snappy-advanced","snappy-conformal-bands"},StringComparer.Ordinal);
async Task<string> Run(string name, string utility, bool split, JsonElement input)
{
    if(utility=="snappyHexMesh"&&originalStrictNames.Contains(name))originalSnappyRequests.Add(name,input.Clone());
    var background=utility=="snappyHexMesh"?NativeCartesianMesh.PrepareSnappyBackground(input):(Input:input,UniformLevel:(int?)null,OriginalCells:(long?)null);
    input=background.Input;
    var dir=Path.Combine(output,name);
    Directory.CreateDirectory(Path.Combine(dir,"system"));Directory.CreateDirectory(Path.Combine(dir,"constant"));
    File.WriteAllText(Path.Combine(dir,"system","controlDict"),control);
    if(utility=="gmshToFoam"){
        var groups=new Dictionary<string,long>();string msh=input.GetProperty("msh").GetString()!;
        NativeCartesianMesh.ValidateGmsh(msh,groups);File.WriteAllText(Path.Combine(dir,"source.msh"),msh);
        if(split)File.WriteAllLines(Path.Combine(dir,"expected-regions.txt"),groups.Keys);
    }else{
        var (dict,cells)=NativeCartesianMesh.Build(input);File.WriteAllText(Path.Combine(dir,"system","blockMeshDict"),dict);
        if(split)File.WriteAllLines(Path.Combine(dir,"expected-regions.txt"),NativeCartesianMesh.CartesianZones(input,cells).Keys);
        if(utility=="snappyHexMesh"){
            var (sd,stl)=NativeCartesianMesh.BuildSnappy(input,cells);Directory.CreateDirectory(Path.Combine(dir,"constant","geometry"));
            File.WriteAllText(Path.Combine(dir,"system","snappyHexMeshDict"),sd);
            foreach(var (file,data) in stl)File.WriteAllBytes(Path.Combine(dir,"constant","geometry",file),data);
            var featureDict=NativeCartesianMesh.BuildSurfaceFeatures(input,stl.Keys);if(featureDict is not null)File.WriteAllText(Path.Combine(dir,"system","surfaceFeaturesDict"),featureDict);
        }
    }
    var source=Path.GetFullPath(Path.Combine(output,"..","tools","native-quality"));
    var staged=Path.Combine(dir,"native-quality-src");
    foreach(var asset in new[]{"foamlensMeshQuality.C","Make/files","Make/options"}){var target=Path.Combine(staged,asset);Directory.CreateDirectory(Path.GetDirectoryName(target)!);File.Copy(Path.Combine(source,asset),target,true);}
    var run=await NativeCadSurfaceCheck.RunProcessAsync("/bin/bash",dir,new[]{"-c",NativeCartesianMesh.Script,"foamlens-mesh-ci",dir,version,utility,split?"split":"single"},TimeSpan.FromMinutes(30),CancellationToken.None);
    File.WriteAllText(Path.Combine(dir,"runner.log"),run.Stdout+"\n"+run.Stderr);
    if(run.ExitCode!=0){
        foreach(var log in Directory.EnumerateFiles(dir,"*.log").OrderBy(x=>x)){
            var lines=File.ReadLines(log).TakeLast(100);
            Console.Error.WriteLine("=== "+name+"/"+Path.GetFileName(log)+" ===\n"+string.Join("\n",lines));
        }
        throw new InvalidOperationException(name+": native runner exit "+run.ExitCode+"\n"+run.Stderr);
    }
    if(File.ReadAllText(Path.Combine(dir,"detected-version.txt")).Trim()!=version)throw new InvalidOperationException("Version mismatch");
    void ExitOk(string file){if(File.ReadAllText(Path.Combine(dir,file)).Trim()!="0")throw new InvalidOperationException(name+": "+file);}
    ExitOk("generation.exit");ExitOk("checkMesh.exit");
    if(split)ExitOk("splitMeshRegions.exit");
    return dir;
}
// Owner-only counting loses the highest-numbered internal cell when it
// is a neighbour of every incident face. Use both topology lists, not
// checkMesh's own report, for the independent count.
int[] ReadCellLabels(string source,string name)
{
    string s=Regex.Replace(source,@"/\*[\s\S]*?\*/|//[^\r\n]*","");
    int header=s.IndexOf('}');if(header<0)throw new InvalidOperationException("Missing "+name+" header");
    var metadata=s[..header];
    if(!Regex.IsMatch(metadata,@"\bformat\s+ascii\s*;")||!Regex.IsMatch(metadata,@"\bclass\s+labelList\s*;")||!Regex.IsMatch(metadata,@"\bobject\s+"+Regex.Escape(name)+@"\s*;"))throw new InvalidOperationException("Invalid native "+name+" identity");
    string body=s[(header+1)..];
    var regular=Regex.Match(body,@"^\s*(\d+)\s*\(([\s\S]*?)\)\s*;?\s*$");
    if(regular.Success){
        int count=int.Parse(regular.Groups[1].Value,CultureInfo.InvariantCulture);
        if(count>5000000)throw new InvalidOperationException("Fixture label list exceeds bounded test allocation");
        string[] tokens=regular.Groups[2].Value.Split((char[]?)null,StringSplitOptions.RemoveEmptyEntries);
        if(tokens.Length!=count||tokens.Any(v=>!Regex.IsMatch(v,@"\A[0-9]+\z")))throw new InvalidOperationException("Invalid "+name+" count or labels");
        return tokens.Select(x=>int.Parse(x,CultureInfo.InvariantCulture)).ToArray();
    }
    var uniform=Regex.Match(body,@"^\s*(\d+)\s*\{\s*(\d+)\s*\}\s*;?\s*$");
    if(!uniform.Success)throw new InvalidOperationException("Unexpected native "+name+" list");
    int size=int.Parse(uniform.Groups[1].Value,CultureInfo.InvariantCulture);
    if(size<=0||size>5000000)throw new InvalidOperationException("Invalid uniform "+name+" count");
    return Enumerable.Repeat(int.Parse(uniform.Groups[2].Value,CultureInfo.InvariantCulture),size).ToArray();
}
int TopologyCellCount(int[] owner,int[] neighbour)
{
    if(owner.Length==0||neighbour.Length>owner.Length)throw new InvalidOperationException("Invalid owner/neighbour lengths");
    for(int i=0;i<neighbour.Length;i++)if(owner[i]==neighbour[i])throw new InvalidOperationException("Identical owner/neighbour");
    var ids=new HashSet<int>(owner);ids.UnionWith(neighbour);
    if(ids.Min()!=0||ids.Max()!=ids.Count-1)throw new InvalidOperationException("Noncontiguous cell labels");
    return ids.Count;
}
string LabelFixture(string name,string body)=>"FoamFile { format ascii; class labelList; object "+name+"; }\n"+body;
var testOwners=ReadCellLabels(LabelFixture("owner","4(0 1 0 1)"),"owner");
var testNeighbours=ReadCellLabels(LabelFixture("neighbour","2{2}"),"neighbour");
if(testOwners.Max()+1!=2||TopologyCellCount(testOwners,testNeighbours)!=3)throw new InvalidOperationException("Neighbour-only final cell regression failed");
if(TopologyCellCount(ReadCellLabels(LabelFixture("owner","2{0}"),"owner"),ReadCellLabels(LabelFixture("neighbour","0()"),"neighbour"))!=1)throw new InvalidOperationException("Uniform owner / empty neighbour regression failed");
foreach(var bad in new[]{LabelFixture("owner","2(0 -1)"),LabelFixture("owner","3(0 1)"),LabelFixture("wrong","2(0 1)"),LabelFixture("owner","2(0 1) trailing")}){
    bool denied=false;try{_=ReadCellLabels(bad,"owner");}catch(InvalidOperationException){denied=true;}if(!denied)throw new InvalidOperationException("Invalid topology list accepted");
}
foreach(var bad in new[]{(new[]{0,2},Array.Empty<int>()),(new[]{0},new[]{0}),(new[]{0},new[]{1,2})}){
    bool denied=false;try{_=TopologyCellCount(bad.Item1,bad.Item2);}catch(InvalidOperationException){denied=true;}if(!denied)throw new InvalidOperationException("Invalid cell topology accepted");
}
Console.WriteLine("PASS independent owner+neighbour cell counting, including neighbour-only highest ID");
int Cells(string dir,string? region=null)
{
    var path=region is null?Path.Combine(dir,"constant","polyMesh"):Path.Combine(dir,"constant",region,"polyMesh");
    foreach(var file in new[]{"points","faces","owner","neighbour","boundary"})if(!File.Exists(Path.Combine(path,file)))throw new InvalidOperationException("Missing native "+path+"/"+file);
    var owner=ReadCellLabels(File.ReadAllText(Path.Combine(path,"owner")),"owner");
    var neighbour=ReadCellLabels(File.ReadAllText(Path.Combine(path,"neighbour")),"neighbour");
    int count=TopologyCellCount(owner,neighbour);
    if(owner.Max()+1!=count)Console.WriteLine("Native topology "+Path.GetFileName(dir)+": owner-only count "+(owner.Max()+1)+" vs owner+neighbour "+count);
    return count;
}
// Summarize exact receipts without inferring missing values as zero. Keep
// full logs in the artifact; a diagnostic PASS is not a Mesh OK certificate.
object QualityReceipt(string log,int? code,string file){
    var status=NativeCartesianMesh.QualityStatus(code,log);
    var end=Regex.Matches(log,@"(?m)^[ \t]*End[ \t\r]*$");
    var failures=Regex.Matches(log,@"(?m)^[ \t]*Failed[ \t]+(\d+)[ \t]+mesh checks?\.[ \t\r]*$");
    long? failedChecks=null;
    if(status=="mesh-ok-reported")failedChecks=0;
    else if(code==0&&status=="checks-failed"&&end.Count==1&&failures.Count==1&&failures[0].Index<end[0].Index&&!log.Contains("[truncated]",StringComparison.Ordinal)&&string.IsNullOrWhiteSpace(log[(end[0].Index+end[0].Length)..])&&long.TryParse(failures[0].Groups[1].Value,NumberStyles.None,CultureInfo.InvariantCulture,out long n)&&n>0)failedChecks=n;
    var markers=log.Split('\n').Select(x=>x.Trim()).Where(x=>x.StartsWith("***",StringComparison.Ordinal)||Regex.IsMatch(x,@"^Failed \d+ mesh checks?\.$")||Regex.IsMatch(x,@"(?i)\bFOAM\s+FATAL\b")).Take(32).Select(x=>x[..Math.Min(x.Length,512)]).ToArray();
    return new{file,exitCode=code,status,failedChecks,cells=NativeCartesianMesh.FinalMeshCellCount(code,log),metrics=NativeCartesianMesh.FinalMeshQuality(code,log),markers};
}
object[] ScenarioQuality(string name){
    var dir=Path.Combine(output,name);
    if(!Directory.Exists(dir))return Array.Empty<object>();
    return Directory.EnumerateFiles(dir,"checkMesh*.log").OrderBy(x=>x,StringComparer.Ordinal).Select(file=>{
        var sidecar=Path.ChangeExtension(file,".exit");
        int? code=File.Exists(sidecar)&&int.TryParse(File.ReadAllText(sidecar).Trim(),out var parsed)?parsed:null;
        var info=new FileInfo(file);
        if(info.Length>16*1024*1024)return QualityReceipt("[truncated]",code,Path.GetFileName(file));
        return QualityReceipt(File.ReadAllText(file),code,Path.GetFileName(file));
    }).ToArray();
}
void CheckLog(string dir,string file)
{
    string log=File.ReadAllText(Path.Combine(dir,file));
    var exitPath=Path.Combine(dir,Path.ChangeExtension(file,".exit"));
    int? code=File.Exists(exitPath)&&int.TryParse(File.ReadAllText(exitPath).Trim(),out var parsed)?parsed:null;
    if(NativeCartesianMesh.QualityStatus(code,log)!="mesh-ok-reported"||log.Contains("Failed ",StringComparison.Ordinal)){
        Console.Error.WriteLine("=== quality evidence "+dir+"/"+file+" ===\n"+log);
        throw new InvalidOperationException("Mesh quality check did not report Mesh OK: "+JsonSerializer.Serialize(QualityReceipt(log,code,file)));
    }
}
var outcomes=new Dictionary<string,object>();
async Task Scenario(string name,Func<Task<object>> action){
    try{var evidence=await action();var quality=ScenarioQuality(name);outcomes[name]=new{passed=true,evidence,quality};Console.WriteLine("PASS "+name+" "+JsonSerializer.Serialize(quality));}
    catch(Exception e){var quality=ScenarioQuality(name);outcomes[name]=new{passed=false,error=e.Message,quality};Console.Error.WriteLine("FAIL "+name+": "+e+"\nQUALITY "+JsonSerializer.Serialize(quality));}
}
if(suite!="snappy")await Scenario("cartesian",async()=>{
var cart=await Run("cartesian","blockMesh",true,JsonSerializer.SerializeToElement(new{axes,patches,zones}));
foreach(var region in new[]{"metal","mold"}){
    if(Cells(cart,region)!=256)throw new InvalidOperationException("Wrong split Cartesian region cell count");
    CheckLog(cart,"checkMesh."+region+".log");
    var q=Path.Combine(cart,"nativeQuality."+region);
    var qualityExit=Path.Combine(cart,"nativeQuality."+region+".exit");
    if(!File.Exists(qualityExit)||File.ReadAllText(qualityExit).Trim()!="0"){
        foreach(var logName in new[]{"nativeQualityBuild.log","nativeQuality."+region+".log"}){
            var logPath=Path.Combine(cart,logName);
            if(File.Exists(logPath))Console.Error.WriteLine("=== "+logName+" ===\n"+string.Join("\n",File.ReadLines(logPath).TakeLast(150)));
        }
        throw new InvalidOperationException("Native quality extractor failed in "+region);
    }
    var manifest=File.ReadAllText(Path.Combine(q,"complete.txt"));
    if(!manifest.Contains("region="+region+"\n")||!manifest.Contains("cells=256\n"))throw new InvalidOperationException("Native quality region mismatch");
    var vols=File.ReadLines(Path.Combine(q,"cellVolume.csv")).Skip(1).Select(l=>double.Parse(l.Split(',')[1],CultureInfo.InvariantCulture)).ToArray();
    if(vols.Length!=256||vols.Any(v=>Math.Abs(v-1.0/512)>1e-12))throw new InvalidOperationException("Native cell volume analytical gate");
    var angles=File.ReadLines(Path.Combine(q,"nonOrthogonality.csv")).Skip(1).Select(l=>double.Parse(l.Split(',')[1],CultureInfo.InvariantCulture)).ToArray();
    if(angles.Length==0||angles.Any(v=>Math.Abs(v)>1e-5))throw new InvalidOperationException("Native orthogonality analytical gate");
}
return new{metal=256,mold=256};});
// Actual split-region verification of the production exact cuboid planner.
if(suite=="core"&&args.Length>3){
 using var fixtures=JsonDocument.Parse(File.ReadAllText(args[3]));
 if(fixtures.RootElement.GetArrayLength()!=2)throw new InvalidOperationException("Expected two cuboid partition fixtures");
 var seen=new HashSet<string>(StringComparer.Ordinal);
 foreach(var item in fixtures.RootElement.EnumerateArray()){
  string name=item.GetProperty("name").GetString()??"";
  if(name is not ("cuboid-region-single" or "cuboid-region-multi")||!seen.Add(name))throw new InvalidOperationException("Invalid cuboid fixture name");
  await Scenario(name,async()=>{
   var expected=item.GetProperty("expected").EnumerateObject().ToDictionary(x=>x.Name,x=>x.Value.GetInt32());
   // Snapshot evidence as owned numeric dictionaries; the fixture JsonDocument
   // is disposed before the final summary is serialized.
   var expectedVolumes=item.GetProperty("volumes").EnumerateObject().ToDictionary(x=>x.Name,x=>x.Value.GetDouble());
   var expectedFaces=item.GetProperty("faces").EnumerateObject().ToDictionary(x=>x.Name,x=>x.Value.GetInt32());
   var cfg=item.GetProperty("payload");var total=expected.Values.Sum();
   if(NativeCartesianMesh.Build(cfg).Cells!=total)throw new InvalidOperationException("Cuboid plan cell accounting mismatch");
   var dir=await Run(name,"blockMesh",true,cfg);
   foreach(var (region,n) in expected){
    if(Cells(dir,region)!=n)throw new InvalidOperationException("Unexpected native region cells "+region);
    CheckLog(dir,"checkMesh."+region+".log");
    var quality=Path.Combine(dir,"nativeQuality."+region);
    var exit=Path.Combine(dir,"nativeQuality."+region+".exit");
    if(!File.Exists(exit)||File.ReadAllText(exit).Trim()!="0")throw new InvalidOperationException("Missing native quality "+region);
    var vols=File.ReadLines(Path.Combine(quality,"cellVolume.csv")).Skip(1).Select(l=>double.Parse(l.Split(',')[1],CultureInfo.InvariantCulture)).ToArray();
    if(vols.Length!=n||vols.Any(v=>!double.IsFinite(v)||v<=0)||Math.Abs(vols.Sum()-expectedVolumes[region])>1e-10)throw new InvalidOperationException("Native CAD volume mismatch "+region);
   }
   // Read both native interface patch counts; require the exact planned count
   // on both sides, rather than just finding a patch name.
   int PatchFaces(string region,string patch){
    var body=File.ReadAllText(Path.Combine(dir,"constant",region,"polyMesh","boundary"));
    var matches=Regex.Matches(body,@"(?m)^\s*"+Regex.Escape(patch)+@"\s*\{([^}]+)\}");
    if(matches.Count!=1)throw new InvalidOperationException("Missing or duplicate native interface "+patch);
    var m=Regex.Match(matches[0].Groups[1].Value,@"\bnFaces\s+(\d+)\s*;");
    if(!m.Success)throw new InvalidOperationException("Missing native interface face count");
    return int.Parse(m.Groups[1].Value,CultureInfo.InvariantCulture);
   }
   foreach(var (region,count) in expectedFaces){
    if(PatchFaces("background","background_to_"+region)!=count||PatchFaces(region,region+"_to_background")!=count)throw new InvalidOperationException("Native CAD interface face count mismatch "+region);
   }
   return new{regions=expected,volumes=expectedVolumes,interfaceFaces=expectedFaces,quality="mesh-ok-reported",physicalAcceptance=false};
  });
 }
}
// Serialize after the fixture scope has ended; this catches a borrowed JsonElement
// even when every native quality check succeeded. The final summary still runs.
if(suite=="core"&&args.Length>3){
 foreach(var name in new[]{"cuboid-region-single","cuboid-region-multi"})
  _=JsonSerializer.Serialize(outcomes[name]);
}
// Each region is 2×2×2 HEX8 cells with internal neighbours in all
// three axes. A one-cell region is underdetermined by checkMesh, even
// when its volume and geometric shape are perfect.
string ConformalGmsh()
{
    int Node(int x,int y,int z)=>1+x+5*(y+3*z);
    var nodes=new List<string>();
    for(int z=0;z<=2;z++)for(int y=0;y<=2;y++)for(int x=0;x<=4;x++)
        nodes.Add($"{Node(x,y,z)} {x} {y} {z}");
    var elements=new List<string>();int id=0;
    for(int z=0;z<2;z++)for(int y=0;y<2;y++)for(int x=0;x<4;x++){
        int group=x<2?2:3;
        int[] v={Node(x,y,z),Node(x+1,y,z),Node(x+1,y+1,z),Node(x,y+1,z),Node(x,y,z+1),Node(x+1,y,z+1),Node(x+1,y+1,z+1),Node(x,y+1,z+1)};
        elements.Add($"{++id} 5 2 {group} {group} "+string.Join(" ",v));
    }
    for(int z=0;z<2;z++)for(int y=0;y<2;y++){
        int[] v={Node(2,y,z),Node(2,y+1,z),Node(2,y+1,z+1),Node(2,y,z+1)};
        elements.Add($"{++id} 3 2 1 1 "+string.Join(" ",v));
    }
    return string.Join("\n",new[]{"$MeshFormat","2.2 0 8","$EndMeshFormat","$PhysicalNames","3","2 1 \"fl_2_201\"","3 2 \"fl_3_101\"","3 3 \"fl_3_102\"","$EndPhysicalNames","$Nodes",nodes.Count.ToString(CultureInfo.InvariantCulture)}
        .Concat(nodes).Concat(new[]{"$EndNodes","$Elements",elements.Count.ToString(CultureInfo.InvariantCulture)}).Concat(elements).Concat(new[]{"$EndElements",""}));
}
if(suite!="snappy")await Scenario("gmsh",async()=>{
var gmsh=await Run("gmsh","gmshToFoam",true,JsonSerializer.SerializeToElement(new{msh=ConformalGmsh()}));
foreach(var region in new[]{"fl_3_101","fl_3_102"}){
    if(Cells(gmsh,region)!=8)throw new InvalidOperationException("Wrong Gmsh split region cell count");
    CheckLog(gmsh,"checkMesh."+region+".log");
}
return new{metal=8,mold=8};});
// Closed outward-wound cube inside background, retained external point
// deliberately not on a background cell face.
var v=new float[][]{new[]{.25f,.25f,.25f},new[]{.75f,.25f,.25f},new[]{.75f,.75f,.25f},new[]{.25f,.75f,.25f},new[]{.25f,.25f,.75f},new[]{.75f,.25f,.75f},new[]{.75f,.75f,.75f},new[]{.25f,.75f,.75f}};
int[][] faces={new[]{0,3,2,1},new[]{4,5,6,7},new[]{0,1,5,4},new[]{1,2,6,5},new[]{2,3,7,6},new[]{3,0,4,7}};
using var stream=new MemoryStream();using(var bw=new BinaryWriter(stream,Encoding.ASCII,true)){
    bw.Write(new byte[80]);bw.Write((uint)12);
    foreach(var face in faces)foreach(var t in new[]{new[]{face[0],face[1],face[2]},new[]{face[0],face[2],face[3]}}){
        var a=v[t[0]];var b=v[t[1]];var c=v[t[2]];
        float[] u={b[0]-a[0],b[1]-a[1],b[2]-a[2]},w={c[0]-a[0],c[1]-a[1],c[2]-a[2]};
        float[] normal={u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]};
        var len=MathF.Sqrt(normal.Sum(x=>x*x));foreach(var x in normal)bw.Write(x/len);
        foreach(var i in t)foreach(var x in v[i])bw.Write(x);bw.Write((ushort)0);
    }
}
// Native retained-point STL containment regression. Before this repair an
// insidePoint physically inside the same closed 12-triangle solid was accepted,
// potentially retaining the wrong region and making any solver-ready claim unsafe.
// Run this before ALL native Foundation 13/14 meshing (and in the core suite).
{
    byte[] solid=stream.ToArray();
    var exact=NativeCartesianMesh.TryExactStlCuboid(solid);
    if(exact is null||exact.Min.Any(x=>Math.Abs(x-.25)>1e-7)||exact.Max.Any(x=>Math.Abs(x-.75)>1e-7))
        throw new InvalidOperationException("Outward-wound native cuboid containment was not recognized.");
    var encoded=Convert.ToBase64String(solid);
    JsonElement Request(double[] point)=>JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=point,minLevel=1,maxLevel=1,maxCells=20000,stlBase64=encoded}});
    foreach(var insideSolid in new[]{new[]{.5,.5,.5},new[]{.25,.5,.5},new[]{.75,.75,.75}})
    {
        bool blocked=false;
        try{NativeCartesianMesh.BuildSnappy(Request(insideSolid),512);}
        catch(ArgumentException e) when(e.Message.Contains("inside or on closed CAD cuboid",StringComparison.Ordinal)){blocked=true;}
        if(!blocked)throw new InvalidOperationException("Native accepted physical retained point inside/on staged closed STL.");
    }
    foreach(var onGrid in new[]{new[]{.125,.11,.11},new[]{.11,.5,.11},new[]{.11,.11,.75}})
    {
        bool blocked=false;
        try{NativeCartesianMesh.BuildSnappy(Request(onGrid),512);}
        catch(ArgumentException e) when(e.Message.Contains("known Cartesian mesh face planes",StringComparison.Ordinal)){blocked=true;}
        if(!blocked)throw new InvalidOperationException("Native accepted a retained point on a provable Cartesian cell-face plane.");
    }
    if(NativeCartesianMesh.RetainedPointGridPlanes(JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>()}),new[]{.11,.11,.11}).Length!=0)
        throw new InvalidOperationException("Native falsely rejected an interior retained fluid point.");
    var good=NativeCartesianMesh.BuildSnappy(Request(new[]{.11,.11,.11}),512);
    if(good.Surfaces.Count!=1||!good.Dictionary.Contains("insidePoint (0.11 0.11 0.11);"))
        throw new InvalidOperationException("Native rejected valid exterior retained fluid point.");
    var nonCuboid=solid.ToArray();
    System.Buffers.Binary.BinaryPrimitives.WriteSingleLittleEndian(nonCuboid.AsSpan(96,4),.47f);
    if(NativeCartesianMesh.TryExactStlCuboid(nonCuboid) is not null)
        throw new InvalidOperationException("Native interpreted altered/noncuboid STL as a proven closed solid.");
    var reverse=solid.ToArray();
    for(int d=0;d<3;d++)
    {
        byte[] a=reverse.AsSpan(96+4*d,4).ToArray();
        reverse.AsSpan(96+12+4*d,4).CopyTo(reverse.AsSpan(96+4*d,4));
        a.CopyTo(reverse.AsSpan(96+12+4*d,4));
    }
    if(NativeCartesianMesh.TryExactStlCuboid(reverse) is not null)
        throw new InvalidOperationException("Native accepted inward-facing STL as a proven outward closed cuboid.");
    Console.WriteLine("PASS native closed STL retained-point exclusion, boundary cases, exterior and noncuboid fail-open-proof controls");
}
// A separate aligned, level-zero castellated control isolates cell
// selection from refinement transitions and surface snapping. The three
// existing strict snapped mesh scenarios below remain unchanged.
if(suite!="core")await Scenario("snappy-aligned-control",async()=>{
    var dir=await Run("snappy-aligned-control","snappyHexMesh",false,JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=0,maxLevel=0,maxCells=20000,snapEnabled=false,transitionLayers=2,stlBase64=Convert.ToBase64String(stream.ToArray())}}));
    int cells=Cells(dir);if(cells!=448)throw new InvalidOperationException("Aligned castellated control expected 448 external cells, got "+cells);
    CheckLog(dir,"checkMesh.log");
    return new{cells,quality="Mesh OK",snap=false,refinement=0};
});
// Strict alternate path: same level-one near-surface cell size but
// uniformly refined background, no octree transition. Original strict
// cases remain in the suite; an alternate pass cannot hide their failure.
if(suite!="core")await Scenario("snappy-uniform-background",async()=>{
    var cfg=JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,uniformBackground=true,snapEnabled=false,stlBase64=Convert.ToBase64String(stream.ToArray())}});
    var prepared=NativeCartesianMesh.PrepareSnappyBackground(cfg);
    if(prepared.UniformLevel!=1||prepared.OriginalCells!=512||NativeCartesianMesh.Build(prepared.Input).Cells!=4096)throw new InvalidOperationException("Uniform background accounting failed");
    var dir=await Run("snappy-uniform-background","snappyHexMesh",false,cfg);
    int cells=Cells(dir);if(cells!=3584)throw new InvalidOperationException("Expected 3584 aligned external cells, got "+cells);
    CheckLog(dir,"checkMesh.log");
    return new{cells,backgroundCells=4096,originalBackgroundCells=512,localRefinement=0,quality="Mesh OK",snap=false};
});
// Repeat the original refinement with snapping disabled. This diagnostic
// must produce a valid mesh snapshot and a determinate quality report;
// its mesh-quality status is separate from the strict snapped scenarios.
if(suite!="core")await Scenario("snappy-refinement-diagnostic",async()=>{
    var dir=await Run("snappy-refinement-diagnostic","snappyHexMesh",false,JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,snapEnabled=false,transitionLayers=3,stlBase64=Convert.ToBase64String(stream.ToArray())}}));
    int cells=Cells(dir);if(cells<=0||cells==512)throw new InvalidOperationException("Castellated refinement diagnostic did not change mesh");
    string log=File.ReadAllText(Path.Combine(dir,"checkMesh.log"));string quality=NativeCartesianMesh.QualityStatus(0,log);
    if(quality is not ("mesh-ok-reported" or "checks-failed"))throw new InvalidOperationException("Missing determinate quality evidence");
    if(quality=="checks-failed"&&!Directory.Exists(Path.Combine(dir,"constant","polyMesh","sets")))throw new InvalidOperationException("Expected native defect sets for rejected mesh");
    Console.WriteLine("Diagnostic quality: "+quality);
    return new{cells,quality,snap=false,transitionLayers=3,qualityCertified=false};
});
if(suite!="core")await Scenario("snappy-explicit-recovery",async()=>{
    var dir=await Run("snappy-explicit-recovery","snappyHexMesh",false,JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,explicitFeatures=true,transitionLayers=3,stlBase64=Convert.ToBase64String(stream.ToArray())}}));
    if(File.ReadAllText(Path.Combine(dir,"surfaceFeatures.exit")).Trim()!="0")throw new InvalidOperationException("Explicit feature extraction failed");
    int cells=Cells(dir);if(cells<=0||cells==512)throw new InvalidOperationException("Explicit recovery did not create a mesh");
    string log=File.ReadAllText(Path.Combine(dir,"checkMesh.log"));string quality=NativeCartesianMesh.QualityStatus(0,log);
    if(quality is not ("mesh-ok-reported" or "checks-failed"))throw new InvalidOperationException("Missing determinate explicit recovery quality");
    Console.WriteLine("Explicit feature recovery quality: "+quality);
    return new{cells,quality,qualityCertified=false};
});
if(suite!="core")await Scenario("snappy",async()=>{
var snappy=await Run("snappy","snappyHexMesh",false,JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,stlBase64=Convert.ToBase64String(stream.ToArray())}}));
var snappyCells=Cells(snappy);if(snappyCells<=0||snappyCells==512)throw new InvalidOperationException("Snappy did not produce a different mesh");
CheckLog(snappy,"checkMesh.log");
return new{cells=snappyCells};});
byte[] SmallCube(float offset)
{
    var data=stream.ToArray();
    for(int i=0;i<12;i++)for(int j=0;j<9;j++){
        var at=data.AsSpan(84+50*i+12+4*j,4);
        float original=System.Buffers.Binary.BinaryPrimitives.ReadSingleLittleEndian(at);
        System.Buffers.Binary.BinaryPrimitives.WriteSingleLittleEndian(at,original*.5f+offset);
    }
    return data;
}
// Separate experimental alternatives with actual snapping on non-aligned geometry.
 // The original strict local refinement scenarios remain mandatory and unchanged.
 // Non-aligned surfaces use the same fixture shape at a shifted scale.
foreach(bool explicitFeatures in new[]{false,true}){
 if(suite=="core")break;
 string scenario=explicitFeatures?"snappy-uniform-unaligned-explicit":"snappy-uniform-unaligned-implicit";
 await Scenario(scenario,async()=>{
  var shifted=SmallCube(.143f);
  var cfg=JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,uniformBackground=true,snapEnabled=true,explicitFeatures,transitionLayers=3,stlBase64=Convert.ToBase64String(shifted)}});
  var prepared=NativeCartesianMesh.PrepareSnappyBackground(cfg);
  if(prepared.UniformLevel!=1||prepared.OriginalCells!=512||NativeCartesianMesh.Build(prepared.Input).Cells!=4096)throw new InvalidOperationException("Uniform snapped background accounting failed");
  var dir=await Run(scenario,"snappyHexMesh",false,cfg);int cells=Cells(dir);
  if(cells<=0||cells>=4096)throw new InvalidOperationException("Expected retained subset of uniform background");
  string log=File.ReadAllText(Path.Combine(dir,"checkMesh.log"));string quality=NativeCartesianMesh.QualityStatus(0,log);
  if(quality is not ("mesh-ok-reported" or "checks-failed"))throw new InvalidOperationException("Missing native quality evidence");
  if(explicitFeatures&&File.ReadAllText(Path.Combine(dir,"surfaceFeatures.exit")).Trim()!="0")throw new InvalidOperationException("Explicit feature extraction failed");
  Console.WriteLine(scenario+" quality: "+quality);
  return new{cells,quality,snap=true,explicitFeatures,backgroundCells=4096,originalBackgroundCells=512,localRefinement=0,qualityCertified=false};
 });
}
// Independent uniform alternatives: preserve both named surfaces and optional
// layer requests; record actual quality, never substitute for strict local gates.
foreach(bool withLayers in new[]{false,true}){
 if(suite=="core")break;
 string scenario=withLayers?"snappy-uniform-multi-layers":"snappy-uniform-multi-explicit";
 await Scenario(scenario,async()=>{
  var surfaceSettings=withLayers?new[]{new{id=1,minLevel=1,maxLevel=1,layers=1},new{id=2,minLevel=1,maxLevel=1,layers=1}}:new[]{new{id=1,minLevel=1,maxLevel=1,layers=1}}.Take(0).ToArray();
  var cfg=JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,uniformBackground=true,snapEnabled=true,explicitFeatures=true,transitionLayers=3,surfaces=new[]{new{stlBase64=Convert.ToBase64String(SmallCube(.143f))},new{stlBase64=Convert.ToBase64String(SmallCube(.49f))}},surfaceSettings,layerSettings=new{expansionRatio=1.2,finalLayerThickness=.25,minThickness=.1}}});
  var prepared=NativeCartesianMesh.PrepareSnappyBackground(cfg);
  var (dict,surfaces)=NativeCartesianMesh.BuildSnappy(prepared.Input,4096);
  if(surfaces.Count!=2||!dict.Contains("level (0 0)")||(withLayers&&!dict.Contains("nSurfaceLayers 1;")))throw new InvalidOperationException("Uniform multi-surface transform mismatch");
  var dir=await Run(scenario,"snappyHexMesh",false,cfg);int cells=Cells(dir);
  var boundary=File.ReadAllText(Path.Combine(dir,"constant","polyMesh","boundary"));
  if(cells<=0||!boundary.Contains("flSurface_001")||!boundary.Contains("flSurface_002"))throw new InvalidOperationException("Uniform surface identities lost");
  var quality=NativeCartesianMesh.QualityStatus(0,File.ReadAllText(Path.Combine(dir,"checkMesh.log")));
  if(quality is not ("mesh-ok-reported" or "checks-failed"))throw new InvalidOperationException("Missing native quality evidence");
  Console.WriteLine(scenario+" quality: "+quality);
  var finalLayers=withLayers?NativeCartesianMesh.FinalLayerEvidence(0,File.ReadAllText(Path.Combine(dir,"generation.log")),NativeCartesianMesh.RequestedSurfaceLayers(prepared.Input)):null;
  if(withLayers){
   if(finalLayers is null)throw new InvalidOperationException("Final native layer table missing or ambiguous");
   Console.WriteLine(scenario+" final native layers: "+JsonSerializer.Serialize(finalLayers));
  }
  return new{cells,quality,surfaces=2,withLayers,finalLayers,layerCoverageCertified=false,qualityCertified=false};
 });
}
// Controlled recovery experiments: same surfaces/retained point and strict
// quality thresholds, vary thickness or background resolution, never the gate.
foreach(var attempt in new[]{(Name:"thicker-050",Level:1,Thickness:.50,Cap:20000),(Name:"thicker-065",Level:1,Thickness:.65,Cap:20000),(Name:"finer-L2",Level:2,Thickness:.25,Cap:100000)}){
 if(suite=="core")break;
 string scenario="snappy-layer-recovery-"+attempt.Name;
 await Scenario(scenario,async()=>{
  var surfaceSettings=new[]{new{id=1,minLevel=attempt.Level,maxLevel=attempt.Level,layers=1},new{id=2,minLevel=attempt.Level,maxLevel=attempt.Level,layers=1}};
  var cfg=JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=attempt.Level,maxLevel=attempt.Level,maxCells=attempt.Cap,uniformBackground=true,snapEnabled=true,explicitFeatures=true,transitionLayers=3,surfaces=new[]{new{stlBase64=Convert.ToBase64String(SmallCube(.143f))},new{stlBase64=Convert.ToBase64String(SmallCube(.49f))}},surfaceSettings,layerSettings=new{expansionRatio=1.2,finalLayerThickness=attempt.Thickness,minThickness=.1}}});
  var prepared=NativeCartesianMesh.PrepareSnappyBackground(cfg);
  long backgroundCells=NativeCartesianMesh.Build(prepared.Input).Cells;
  var (dict,surfaces)=NativeCartesianMesh.BuildSnappy(prepared.Input,backgroundCells);
  if(surfaces.Count!=2||!dict.Contains("minFaceWeight 0.05;")||!dict.Contains("maxConcave 80;")||!dict.Contains("nSurfaceLayers 1;"))throw new InvalidOperationException("Recovery changed strict controls");
  var dir=await Run(scenario,"snappyHexMesh",false,cfg);
  int cells=Cells(dir);
  var boundary=File.ReadAllText(Path.Combine(dir,"constant","polyMesh","boundary"));
  if(cells<=0||!boundary.Contains("flSurface_001")||!boundary.Contains("flSurface_002"))throw new InvalidOperationException("Recovery surface identities lost");
  var quality=NativeCartesianMesh.QualityStatus(0,File.ReadAllText(Path.Combine(dir,"checkMesh.log")));
  if(quality is not ("mesh-ok-reported" or "checks-failed"))throw new InvalidOperationException("Missing native quality evidence");
  string generationLog=File.ReadAllText(Path.Combine(dir,"generation.log"));
  var finalLayers=NativeCartesianMesh.FinalLayerEvidence(0,generationLog,NativeCartesianMesh.RequestedSurfaceLayers(prepared.Input));
  if(finalLayers is null)throw new InvalidOperationException("Missing final recovery layer evidence");
  var peakLowWeightFaces=NativeCartesianMesh.LayerPeakLowWeightFaces(0,generationLog);
  bool positiveOnBoth=finalLayers.Values.All(v=>v.AverageLayers>0);
  bool recoveryObserved=positiveOnBoth&&quality=="mesh-ok-reported";
  var evidence=new{cells,backgroundCells,quality,attempt.Level,attempt.Thickness,finalLayers,peakLowWeightFaces,positiveOnBoth,recoveryObserved,layerCoverageCertified=false,qualityCertified=false};
  Console.WriteLine(scenario+" evidence: "+JsonSerializer.Serialize(evidence));
  return evidence;
 });
}
// Independent new physical sizing/edge-angle diagnostics. Original strict
// scenarios and the previous relative-thickness A/B controls remain intact.
foreach(var attempt in new[]{(Name:"absolute-small",Relative:false,Thickness:.0078125,Minimum:.001953125,Angle:60.0),(Name:"absolute-angle100",Relative:false,Thickness:.0078125,Minimum:.001953125,Angle:100.0),(Name:"relative-angle100",Relative:true,Thickness:.25,Minimum:.1,Angle:100.0)}){
 if(suite=="core")break;
 string scenario="snappy-layer-recovery-"+attempt.Name;
 await Scenario(scenario,async()=>{
  var surfaceSettings=new[]{new{id=1,minLevel=1,maxLevel=1,layers=1},new{id=2,minLevel=1,maxLevel=1,layers=1}};
  var cfg=JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,uniformBackground=true,snapEnabled=true,explicitFeatures=true,transitionLayers=3,surfaces=new[]{new{stlBase64=Convert.ToBase64String(SmallCube(.143f))},new{stlBase64=Convert.ToBase64String(SmallCube(.49f))}},surfaceSettings,layerSettings=new{expansionRatio=1.2,finalLayerThickness=attempt.Thickness,minThickness=attempt.Minimum,relativeSizes=attempt.Relative,featureAngle=attempt.Angle}}});
  var prepared=NativeCartesianMesh.PrepareSnappyBackground(cfg);
  var backgroundCells=NativeCartesianMesh.Build(prepared.Input).Cells;
  var (dict,surfaces)=NativeCartesianMesh.BuildSnappy(prepared.Input,backgroundCells);
  if(surfaces.Count!=2||!dict.Contains("minFaceWeight 0.05;")||!dict.Contains("maxConcave 80;")||!dict.Contains("nSurfaceLayers 1;")||!dict.Contains("relativeSizes "+(attempt.Relative?"true":"false")+";")||!dict.Contains("featureAngle "+attempt.Angle.ToString(System.Globalization.CultureInfo.InvariantCulture)+";"))throw new InvalidOperationException("Physical layer recovery changed strict controls or requested sizing.");
  var dir=await Run(scenario,"snappyHexMesh",false,cfg);int cells=Cells(dir);
  var boundary=File.ReadAllText(Path.Combine(dir,"constant","polyMesh","boundary"));
  if(cells<=0||!boundary.Contains("flSurface_001")||!boundary.Contains("flSurface_002"))throw new InvalidOperationException("Physical layer recovery surface identities lost.");
  var quality=NativeCartesianMesh.QualityStatus(0,File.ReadAllText(Path.Combine(dir,"checkMesh.log")));
  if(quality is not ("mesh-ok-reported" or "checks-failed"))throw new InvalidOperationException("Missing native quality evidence.");
  var generationLog=File.ReadAllText(Path.Combine(dir,"generation.log"));
  var finalLayers=NativeCartesianMesh.FinalLayerEvidence(0,generationLog,NativeCartesianMesh.RequestedSurfaceLayers(prepared.Input));
  if(finalLayers is null)throw new InvalidOperationException("Missing final physical sizing layer evidence.");
  var peakLowWeightFaces=NativeCartesianMesh.LayerPeakLowWeightFaces(0,generationLog);
  bool positiveOnBoth=finalLayers.Values.All(v=>v.AverageLayers>0),recoveryObserved=positiveOnBoth&&quality=="mesh-ok-reported";
  var evidence=new{cells,backgroundCells,quality,attempt.Relative,attempt.Thickness,attempt.Minimum,attempt.Angle,finalLayers,peakLowWeightFaces,positiveOnBoth,recoveryObserved,layerCoverageCertified=false,qualityCertified=false};
  Console.WriteLine(scenario+" evidence: "+JsonSerializer.Serialize(evidence));
  return evidence;
 });
}
// Conformal tensor-product bands, no octree refinement. Exact CAD bounds
// become shared block planes; retain original strict local-refinement fixtures.
if(suite!="core")await Scenario("snappy-conformal-bands",async()=>{
 var bandAxes=Enumerable.Range(0,3).Select(_=>Axis(new[]{0.0,.25,.75,1.0},new[]{1,4,1})).ToArray();
 var cfg=JsonSerializer.SerializeToElement(new{axes=bandAxes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=0,maxLevel=0,maxCells=20000,snapEnabled=false,stlBase64=Convert.ToBase64String(stream.ToArray())}});
 if(NativeCartesianMesh.Build(cfg).Cells!=216)throw new InvalidOperationException("Conformal band count mismatch");
 var dir=await Run("snappy-conformal-bands","snappyHexMesh",false,cfg);
 int cells=Cells(dir);if(cells!=152)throw new InvalidOperationException("Expected 216 background minus 64 aligned interior cells, got "+cells);
 CheckLog(dir,"checkMesh.log");
 return new{cells,backgroundCells=216,localRefinement=0,snap=false,quality="mesh-ok-reported",qualityCertified=false};
});
// Keep the earlier 216-cell strict fixture unchanged. This new case
// separates the two boundary faces by at least two cells and uses finer CAD bands.
if(suite!="core")await Scenario("snappy-conformal-protected-clearance",async()=>{
 var bandAxes=Enumerable.Range(0,3).Select(_=>Axis(new[]{0.0,.25,.75,1.0},new[]{2,8,2})).ToArray();
 var cfg=JsonSerializer.SerializeToElement(new{axes=bandAxes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=0,maxLevel=0,maxCells=20000,snapEnabled=false,stlBase64=Convert.ToBase64String(stream.ToArray())}});
 if(NativeCartesianMesh.Build(cfg).Cells!=1728)throw new InvalidOperationException("Protected conformal count mismatch");
 var dir=await Run("snappy-conformal-protected-clearance","snappyHexMesh",false,cfg);
 int cells=Cells(dir);if(cells!=1216)throw new InvalidOperationException("Expected 1728 background minus 512 interior cells, got "+cells);
 CheckLog(dir,"checkMesh.log");
 return new{cells,backgroundCells=1728,uniformFineReferenceCells=4096,localRefinement=0,snap=false,quality="mesh-ok-reported",qualityCertified=false};
});
// Two disjoint, aligned CAD solids. Independently test a conformal
// background with protected projected gaps; preserve strict original cases.
if(suite!="core")await Scenario("snappy-conformal-protected-multi",async()=>{
 var bandAxes=Enumerable.Range(0,3).Select(_=>Axis(new[]{0.0,.125,.375,.625,.875,1.0},new[]{2,4,2,4,2})).ToArray();
 var cfg=JsonSerializer.SerializeToElement(new{axes=bandAxes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.03125,.03125,.03125},minLevel=0,maxLevel=0,maxCells=20000,snapEnabled=false,surfaces=new[]{new{stlBase64=Convert.ToBase64String(SmallCube(0f))},new{stlBase64=Convert.ToBase64String(SmallCube(.5f))}}}});
 if(NativeCartesianMesh.Build(cfg).Cells!=2744)throw new InvalidOperationException("Protected multi conformal count mismatch");
 var dir=await Run("snappy-conformal-protected-multi","snappyHexMesh",false,cfg);
 int cells=Cells(dir);if(cells!=2616)throw new InvalidOperationException("Expected 2744 background minus 128 aligned interior cells, got "+cells);
 var boundary=File.ReadAllText(Path.Combine(dir,"constant","polyMesh","boundary"));
 if(!boundary.Contains("flSurface_001")||!boundary.Contains("flSurface_002"))throw new InvalidOperationException("Distinct CAD identities lost");
 CheckLog(dir,"checkMesh.log");
 return new{cells,backgroundCells=2744,surfaces=2,localRefinement=0,snap=false,quality="mesh-ok-reported",qualityCertified=false};
});
// Native proof of the actual JavaScript recovery planner, not a hand-built
// approximation. The original strict local/refined gates below are unchanged.
if(suite!="core"&&args.Length>3){
 using var recoveryFixtures=JsonDocument.Parse(File.ReadAllText(args[3]));
 ValidateRecoveryManifest(recoveryFixtures.RootElement);
 var seenRecovery=new HashSet<string>(StringComparer.Ordinal);
 foreach(var fixture in recoveryFixtures.RootElement.EnumerateArray().Where(v=>!v.TryGetProperty("original",out _))){
  string name=fixture.GetProperty("name").GetString()??"";
  if(name is not ("recovery-planner-single" or "recovery-planner-multi" or "recovery-planner-offset" or "recovery-planner-balanced")||!seenRecovery.Add(name))throw new InvalidOperationException("Invalid recovery fixture name");
  await Scenario(name,async()=>{
   var cfg=fixture.GetProperty("payload");
   int background=fixture.GetProperty("background").GetInt32(),retained=fixture.GetProperty("retained").GetInt32(),sourceCount=fixture.GetProperty("sourceCount").GetInt32();
   if(NativeCartesianMesh.Build(cfg).Cells!=background)throw new InvalidOperationException("Production recovery background mismatch");
   var (dict,surfaces)=NativeCartesianMesh.BuildSnappy(cfg,background);
   if(surfaces.Count!=sourceCount||!dict.Contains("snap false;")||!dict.Contains("level (0 0)")||!dict.Contains("minFaceWeight 0.05;"))throw new InvalidOperationException("Recovery request changed strict settings");
   var dir=await Run(name,"snappyHexMesh",false,cfg);
   int cells=Cells(dir);if(cells!=retained)throw new InvalidOperationException("Recovery retained-cell mismatch: "+cells);
   var boundary=File.ReadAllText(Path.Combine(dir,"constant","polyMesh","boundary"));
   for(int i=1;i<=sourceCount;i++)if(!boundary.Contains("flSurface_"+i.ToString("D3",CultureInfo.InvariantCulture)))throw new InvalidOperationException("Recovery CAD identity missing");
   CheckLog(dir,"checkMesh.log");
   return new{cells,background,sourceCount,quality="mesh-ok-reported",qualityCertified=false};
  });
 }
}
if(suite!="core")await Scenario("snappy-multi",async()=>{
var multi=await Run("snappy-multi","snappyHexMesh",false,JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,surfaces=new[]{new{stlBase64=Convert.ToBase64String(SmallCube(.125f))},new{stlBase64=Convert.ToBase64String(SmallCube(.5f))}}}}));
var multiCells=Cells(multi);if(multiCells<=0||multiCells==512)throw new InvalidOperationException("Multi-surface snappy did not produce a different mesh");
CheckLog(multi,"checkMesh.log");
var boundary=File.ReadAllText(Path.Combine(multi,"constant","polyMesh","boundary"));
if(!boundary.Contains("flSurface_001")||!boundary.Contains("flSurface_002"))throw new InvalidOperationException("Both distinct CAD surface patches must be represented");
return new{cells=multiCells,surfaces=2};});

if(suite!="core")await Scenario("snappy-advanced",async()=>{
var advanced=await Run("snappy-advanced","snappyHexMesh",false,JsonSerializer.SerializeToElement(new{axes,patches,zones=Array.Empty<object>(),snappy=new{inside=new[]{.11,.11,.11},minLevel=1,maxLevel=1,maxCells=20000,stlBase64=Convert.ToBase64String(stream.ToArray()),boxes=new[]{new{min=new[]{.05,.05,.05},max=new[]{.23,.23,.23},level=2}},surfaceSettings=new[]{new{id=1,minLevel=1,maxLevel=2,layers=1}},layerSettings=new{expansionRatio=1.2,finalLayerThickness=.25,minThickness=.1}}}));
var advancedCells=Cells(advanced);if(advancedCells<=0||advancedCells==512)throw new InvalidOperationException("Advanced snappy did not produce a different mesh");
CheckLog(advanced,"checkMesh.log");
// Record native layer diagnostics verbatim. A requested layer is not an
// acceptance claim; actual extrusion coverage needs its own evidence.
var advancedLog=File.ReadAllText(Path.Combine(advanced,"generation.log"));
if(!advancedLog.Contains("layer",StringComparison.OrdinalIgnoreCase))throw new InvalidOperationException("Layer stage diagnostics unavailable");
return new{cells=advancedCells,layerCoverageCertified=false};});
// Discriminating prefix runs: reproduce the original failing inputs, not
// altered fixtures. Only top-level snap/addLayers switches may differ.
// Prefix quality is recorded even when failed; original strict scenarios
// remain mandatory and independently red when checkMesh rejects them.
if(suite!="core"){
 foreach(string original in new[]{"snappy","snappy-multi","snappy-advanced","snappy-conformal-bands"}){
  if(!originalSnappyRequests.TryGetValue(original,out var initial))throw new InvalidOperationException("Missing original strict request: "+original);
  var prepared=NativeCartesianMesh.PrepareSnappyBackground(initial);
  var (_,backgroundCells)=NativeCartesianMesh.Build(prepared.Input);
  var (baseline,baselineSurfaces)=NativeCartesianMesh.BuildSnappy(prepared.Input,backgroundCells);
  var settings=initial.GetProperty("snappy");
  bool snap=!settings.TryGetProperty("snapEnabled",out var snapFlag)||snapFlag.GetBoolean();
  bool layers=NativeCartesianMesh.RequestedSurfaceLayers(prepared.Input).Count>0;
  // Test the unmodified prepared background independently of surface
  // removal, including the determinant-zero conformal-bands scenario.
  string backgroundName=original+"-prefix-background";
  await Scenario(backgroundName,async()=>{
   var dir=await Run(backgroundName,"blockMesh",false,prepared.Input);
   if(File.ReadAllText(Path.Combine(dir,"system","blockMeshDict"))!=NativeCartesianMesh.Build(prepared.Input).Dictionary)throw new InvalidOperationException("Background dictionary drift");
   int count=Cells(dir);
   var log=File.ReadAllText(Path.Combine(dir,"checkMesh.log"));
   string quality=NativeCartesianMesh.QualityStatus(0,log);
   if(count!=backgroundCells||NativeCartesianMesh.FinalMeshCellCount(0,log)!=count||quality is not ("mesh-ok-reported" or "checks-failed"))throw new InvalidOperationException("Background topology or quality evidence missing");
   return new{original,stage="background",cells=count,quality,qualityCertified=false,identicalBackgroundDictionary=true};
  });
  var stages=layers?new[]{"castellated","snapped"}:snap?new[]{"castellated"}:Array.Empty<string>();
  foreach(string stage in stages){
   string name=original+"-prefix-"+stage;
   await Scenario(name,async()=>{
    var node=System.Text.Json.Nodes.JsonNode.Parse(initial.GetRawText())!.AsObject();
    node["snappy"]!["diagnosticStage"]=stage;
    var cfg=JsonSerializer.SerializeToElement(node);
    var prefix=NativeCartesianMesh.PrepareSnappyBackground(cfg);
    var (prefixDict,prefixSurfaces)=NativeCartesianMesh.BuildSnappy(prefix.Input,backgroundCells);
    var expected=baseline.Replace("addLayers true;","addLayers false;",StringComparison.Ordinal);
    if(stage=="castellated")expected=expected.Replace("snap true;","snap false;",StringComparison.Ordinal);
    if(prefixDict!=expected||NativeCartesianMesh.Build(prefix.Input).Dictionary!=NativeCartesianMesh.Build(prepared.Input).Dictionary||
       prefixSurfaces.Count!=baselineSurfaces.Count||prefixSurfaces.Any(x=>!baselineSurfaces.TryGetValue(x.Key,out var bytes)||!x.Value.SequenceEqual(bytes))||
       NativeCartesianMesh.BuildSurfaceFeatures(prefix.Input,prefixSurfaces.Keys)!=NativeCartesianMesh.BuildSurfaceFeatures(prepared.Input,baselineSurfaces.Keys))
        throw new InvalidOperationException("Prefix inputs changed beyond stage switches");
    var dir=await Run(name,"snappyHexMesh",false,cfg);
    var cells=Cells(dir);
    var log=File.ReadAllText(Path.Combine(dir,"checkMesh.log"));
    var quality=NativeCartesianMesh.QualityStatus(0,log);
    if(quality is not ("mesh-ok-reported" or "checks-failed")||NativeCartesianMesh.FinalMeshCellCount(0,log)!=cells)throw new InvalidOperationException("Prefix checkMesh evidence missing or cell count mismatch: topology="+cells+", checkMesh="+NativeCartesianMesh.FinalMeshCellCount(0,log)+", quality="+quality);
    return new{original,stage,cells,quality,qualityCertified=false,identicalInputsExceptStageSwitches=true};
   });
  }
 }
}
// Validate identity, not only cardinality. The generator and the native
// runner must agree before any expensive native scenario can be skipped.
void ValidateRecoveryManifest(JsonElement root){
 string[] expected={"recovery-planner-single","recovery-planner-multi","recovery-planner-offset","recovery-planner-balanced","snappy-same-input-recovery","snappy-multi-same-input-recovery","snappy-advanced-same-input-recovery","snappy-advanced-same-input-recovery-angle100","snappy-advanced-same-input-recovery-absolute-small"};
 if(root.ValueKind!=JsonValueKind.Array)throw new InvalidOperationException("Recovery fixture manifest is not an array");
 var actual=root.EnumerateArray().Select(v=>v.GetProperty("name").GetString()??"").ToArray();
 if(actual.Length!=expected.Length||!new HashSet<string>(actual,StringComparer.Ordinal).SetEquals(expected))
  throw new InvalidOperationException("Recovery fixture identity mismatch: "+string.Join(",",actual));
 foreach(var v in root.EnumerateArray()){
  string name=v.GetProperty("name").GetString()!;
  bool sameInput=name.StartsWith("snappy-",StringComparison.Ordinal);
  if(v.TryGetProperty("original",out _)!=sameInput||
     v.TryGetProperty("changedAbsoluteSizing",out _)!=name.EndsWith("-absolute-small",StringComparison.Ordinal)||
     v.TryGetProperty("changedLayerFeatureAngle",out _)!=(name.EndsWith("-angle100",StringComparison.Ordinal)||name.EndsWith("-absolute-small",StringComparison.Ordinal)))
   throw new InvalidOperationException("Recovery fixture classification mismatch: "+name);
 }
}
// Exact invariant: only the explicit layer sizing mode and two physical
// thickness settings may change. The previous relative configuration stays.
string AbsoluteLayerSizing(string dictionary){
 if(!dictionary.Contains("relativeSizes true;")||!dictionary.Contains("finalLayerThickness 0.25;")||
    !Regex.IsMatch(dictionary,@"minThickness 0\.1(?:0+1)?;"))throw new InvalidOperationException("Unexpected baseline relative layer sizing");
 return Regex.Replace(dictionary.Replace("relativeSizes true;","relativeSizes false;",StringComparison.Ordinal).Replace("finalLayerThickness 0.25;","finalLayerThickness 0.00390625;",StringComparison.Ordinal),@"minThickness 0\.1(?:0+1)?;","minThickness 0.0009765625;");
}
// Run the production recovery planner against the actual original STL bytes
// and retained point. Original strict tests above are NEVER replaced.
if(suite!="core"&&args.Length>3){
 using var fixtures=JsonDocument.Parse(File.ReadAllText(args[3]));
 ValidateRecoveryManifest(fixtures.RootElement);
 var alternatives=fixtures.RootElement.EnumerateArray().Where(v=>v.TryGetProperty("original",out _)).ToArray();
 if(alternatives.Length!=5)throw new InvalidOperationException("Expected three same-input and two explicit layer alternatives");
 var originals=new HashSet<string>(StringComparer.Ordinal);
 foreach(var fixture in alternatives){
  var original=fixture.GetProperty("original").GetString()!;
  var name=fixture.GetProperty("name").GetString()!;
  bool changedAngle=fixture.TryGetProperty("changedLayerFeatureAngle",out var angle);
  bool absolute=fixture.TryGetProperty("changedAbsoluteSizing",out var absoluteFlag)&&absoluteFlag.GetBoolean();
  if(absolute&&!changedAngle)throw new InvalidOperationException("Absolute sizing alternative must preserve explicit angle.");
  if(original is not ("snappy" or "snappy-multi" or "snappy-advanced")||
     (changedAngle&&(original!="snappy-advanced"||angle.GetInt32()!=100))||
     name!=original+"-same-input-recovery"+(absolute?"-absolute-small":changedAngle?"-angle100":"")||!originals.Add(name))
      throw new InvalidOperationException("Invalid same-input recovery fixture");
  await Scenario(name,async()=>{
   var initial=originalSnappyRequests[original];var cfg=fixture.GetProperty("payload");
   var s=initial.GetProperty("snappy");var next=cfg.GetProperty("snappy");
   long cells0=NativeCartesianMesh.Build(initial).Cells,cells1=NativeCartesianMesh.Build(cfg).Cells;
   var (baseDict,baseStls)=NativeCartesianMesh.BuildSnappy(initial,cells0);
   var (nextDict,nextStls)=NativeCartesianMesh.BuildSnappy(cfg,cells1);
   if(changedAngle){
    var baseline=alternatives.Single(v=>v.GetProperty("name").GetString()==original+"-same-input-recovery").GetProperty("payload");
    var (baseRecoveryDict,baseRecoveryStls)=NativeCartesianMesh.BuildSnappy(baseline,NativeCartesianMesh.Build(baseline).Cells);
    var expectedAlternative=baseRecoveryDict.Replace("featureAngle 60;","featureAngle 100;",StringComparison.Ordinal);
    if(absolute)expectedAlternative=AbsoluteLayerSizing(expectedAlternative);
    if(!baseRecoveryDict.Contains("featureAngle 60;")||
       nextDict!=expectedAlternative||
       NativeCartesianMesh.Build(cfg).Dictionary!=NativeCartesianMesh.Build(baseline).Dictionary||
       baseRecoveryStls.Count!=nextStls.Count||baseRecoveryStls.Any(v=>!nextStls.TryGetValue(v.Key,out var bytes)||!v.Value.SequenceEqual(bytes)))
        throw new InvalidOperationException("Layer experiment changed outside its explicit angle/sizing parameters");
   }
   var expectedLayerControls=Regex.Match(baseDict,@"addLayersControls\s*\{.*?nLayerIter 50; \}",RegexOptions.Singleline).Value;
   if(changedAngle)expectedLayerControls=expectedLayerControls.Replace("featureAngle 60;","featureAngle 100;",StringComparison.Ordinal);
   if(absolute)expectedLayerControls=AbsoluteLayerSizing(expectedLayerControls);
   if(cells1!=fixture.GetProperty("background").GetInt64()||
      baseStls.Count!=nextStls.Count||baseStls.Any(v=>!nextStls.TryGetValue(v.Key,out var bytes)||!v.Value.SequenceEqual(bytes))||
      !s.GetProperty("inside").EnumerateArray().Select(v=>v.GetDouble()).SequenceEqual(next.GetProperty("inside").EnumerateArray().Select(v=>v.GetDouble()))||
      s.GetProperty("maxCells").GetInt32()!=next.GetProperty("maxCells").GetInt32()||
      !nextDict.Contains("snap true;")||!nextDict.Contains("level (0 0)")||
      Regex.Match(baseDict,@"meshQualityControls\s*\{[^}]*\}").Value!=Regex.Match(nextDict,@"meshQualityControls\s*\{[^}]*\}").Value||
      expectedLayerControls!=Regex.Match(nextDict,@"addLayersControls\s*\{.*?nLayerIter 50; \}",RegexOptions.Singleline).Value||
      !NativeCartesianMesh.RequestedSurfaceLayers(initial).OrderBy(x=>x.Key).SequenceEqual(NativeCartesianMesh.RequestedSurfaceLayers(cfg).OrderBy(x=>x.Key)))
      throw new InvalidOperationException("Same-input recovery altered original CAD, retained point, quality, budget or layer settings");
   var dir=await Run(name,"snappyHexMesh",false,cfg);
   var cellCount=Cells(dir);CheckLog(dir,"checkMesh.log");
   var q=Path.Combine(dir,"nativeQuality");
   if(File.ReadAllText(q+".exit").Trim()!="0")throw new InvalidOperationException("Native metric extraction failed");
   double[] Metric(string metric){
    return File.ReadLines(Path.Combine(q,metric+".csv")).Skip(1).Select((row,i)=>{
     var p=row.Split(',');
     if(p.Length!=2||int.Parse(p[0],CultureInfo.InvariantCulture)!=i)throw new InvalidOperationException("Metric ID mismatch");
     double value=double.Parse(p[1],CultureInfo.InvariantCulture);
     if(!double.IsFinite(value)||value<=0)throw new InvalidOperationException("Nonpositive native metric");
     return value;
    }).ToArray();
   }
   var volumes=Metric("cellVolume");var areas=Metric("faceArea");
   double expected=fixture.GetProperty("retainedVolume").GetDouble(),volume=volumes.Sum();
   // Physical acceptance is separate from quality. These exact cuboids
   // have analytic retained volume and six-face surface area.
   if(volumes.Length!=cellCount||Math.Abs(volume-expected)>1e-8)throw new InvalidOperationException("Recovered retained volume differs from original geometry: "+volume+" vs "+expected);
   var boundary=File.ReadAllText(Path.Combine(dir,"constant","polyMesh","boundary"));
   var patchAreas=new Dictionary<string,double>();
   int surfaceIndex=0;
   foreach(var expectedArea in fixture.GetProperty("areas").EnumerateArray()){
    string patch="flSurface_"+(++surfaceIndex).ToString("D3",CultureInfo.InvariantCulture);
    var matches=Regex.Matches(boundary,@"(?m)^\s*"+Regex.Escape(patch)+@"\s*\{([^}]+)\}");
    if(matches.Count!=1)throw new InvalidOperationException("Missing or duplicate recovered CAD patch "+patch);
    var body=matches[0].Groups[1].Value;
    var m1=Regex.Match(body,@"\bnFaces\s+(\d+)\s*;");
    var m2=Regex.Match(body,@"\bstartFace\s+(\d+)\s*;");
    if(!m1.Success||!m2.Success)throw new InvalidOperationException("CAD patch range unavailable");
    int n=int.Parse(m1.Groups[1].Value,CultureInfo.InvariantCulture),start=int.Parse(m2.Groups[1].Value,CultureInfo.InvariantCulture);
    if(n<=0||start<0||start>areas.Length-n)throw new InvalidOperationException("CAD patch range mismatch");
    double sum=areas.Skip(start).Take(n).Sum();patchAreas.Add(patch,sum);
    if(Math.Abs(sum-expectedArea.GetDouble())>1e-8)throw new InvalidOperationException("Recovered CAD surface area mismatch "+patch);
   }
   var requested=NativeCartesianMesh.RequestedSurfaceLayers(cfg);
   var generationLog=File.ReadAllText(Path.Combine(dir,"generation.log"));
   var layers=NativeCartesianMesh.FinalLayerEvidence(0,generationLog,requested);
   var peakLowWeightFaces=NativeCartesianMesh.LayerPeakLowWeightFaces(0,generationLog);
   var layerStatus=requested.Count==0?"not-requested":layers is null?"unavailable":layers.Any(x=>x.Value.AverageLayers<=0||x.Value.ThicknessM<=0)?"zero-extrusion":"positive-extrusion";
   var evidence=new{original,cells=cellCount,backgroundCells=cells1,sourceBytesIdentical=true,retainedPointIdentical=true,strictQualityUnchanged=true,layerFeatureAngle=changedAngle?100:60,relativeLayerSizing=!absolute,absoluteSizingM=absolute?(double?)0.00390625:null,volume,patchAreas,layers,layerStatus,peakLowWeightFaces,qualityCertified=false,physicalOwnerAcceptance=false};
   string json=JsonSerializer.Serialize(evidence);
   File.WriteAllText(Path.Combine(dir,"recovery-evidence.json"),json);
   Console.WriteLine("SAME_INPUT_RECOVERY "+name+" "+json);
   if(requested.Count>0&&layerStatus!="positive-extrusion")throw new InvalidOperationException("Mesh OK is not layer success: no positive retained extrusion evidence");
   return evidence;
  });
 }
}
// Discriminate nonuniform-background effects from layer controls. Unlike
// another thickness sweep, change ONLY the background axes. The cube and
// retained point are identical to the failed advanced case, the 20k budget
// stays, and all original strict cases above remain mandatory.
if(suite!="core"&&args.Length>3)foreach(string variant in new[]{"coarse","fine","relative60","relative100","wall-absolute100","wall-relative100","wall-relative60"}){
 bool wall=variant.StartsWith("wall-",StringComparison.Ordinal);
 bool targetControl=!wall&&variant!="coarse",relativeControl=variant.Contains("relative",StringComparison.Ordinal);
 int angle=variant.EndsWith("relative60",StringComparison.Ordinal)?60:100;
 string scenario=wall?"snappy-advanced-"+variant+"-control":relativeControl?"snappy-advanced-uniform-"+variant+"-control":targetControl?"snappy-advanced-uniform-target-control":"snappy-advanced-uniform-layer-control";
 await Scenario(scenario,async()=>{
 using var manifest=JsonDocument.Parse(File.ReadAllText(args[3]));
 ValidateRecoveryManifest(manifest.RootElement);
 var row=manifest.RootElement.EnumerateArray().Single(v=>v.GetProperty("name").GetString()=="snappy-advanced-same-input-recovery-absolute-small");
 var baseline=row.GetProperty("payload");var uniform=wall
  ?row.GetProperty("wallControls").EnumerateArray().Single(x=>x.GetProperty("key").GetString()==variant[5..])
  :relativeControl?row.GetProperty("uniformRelativeControls").EnumerateArray().Single(x=>x.GetProperty("angle").GetInt32()==angle):row.GetProperty(targetControl?"uniformTargetControl":"uniformLayerControl");var cfg=uniform.GetProperty("payload");
 long expectedBackground=wall?19683:targetControl?32768:13824,expectedRetained=wall?15587:targetControl?28672:12096;
 if(wall&&(uniform.GetProperty("wallSpacingM").GetDouble()!=.03125||uniform.GetProperty("expectedPatchFacesBeforeLayers").GetInt32()!=1536||cfg.GetProperty("snappy").GetProperty("maxCells").GetInt32()!=20000))
  throw new InvalidOperationException("Wall pitch, face count or original 20k budget mismatch");
 if(uniform.GetProperty("background").GetInt64()!=expectedBackground||uniform.GetProperty("expectedRetainedBeforeLayers").GetInt64()!=expectedRetained||uniform.GetProperty("expectedRetainedVolume").GetDouble()!=.875||uniform.GetProperty("localResolutionEquivalent").GetBoolean())throw new InvalidOperationException("Production uniform planner evidence mismatch");
 if(uniform.GetProperty("projectedResolution").GetProperty("notCoarserThanProjectedTargets").GetBoolean()!=(targetControl||wall))throw new InvalidOperationException("Uniform nominal target receipt mismatch");
 var background=NativeCartesianMesh.Build(cfg).Cells;
 var (before,source)=NativeCartesianMesh.BuildSnappy(baseline,NativeCartesianMesh.Build(baseline).Cells);
 var (after,surfaces)=NativeCartesianMesh.BuildSnappy(cfg,background);
 var expectedSettings=System.Text.Json.Nodes.JsonNode.Parse(baseline.GetProperty("snappy").GetRawText())!;
 if(targetControl){
  if(uniform.GetProperty("explicitBudget").GetInt32()!=40000||baseline.GetProperty("snappy").GetProperty("maxCells").GetInt32()!=20000)throw new InvalidOperationException("Explicit diagnostic budget mismatch");
  expectedSettings["maxCells"]=40000;
  before=before.Replace("maxLocalCells 20000; maxGlobalCells 20000;","maxLocalCells 40000; maxGlobalCells 40000;",StringComparison.Ordinal);
 }
 if(relativeControl){
  var sizing=uniform.GetProperty("layerSizing");
  if(sizing.GetProperty("mode").GetString()!="relative-isotropic"||sizing.GetProperty("nominalCellSizeM").GetDouble()!=.03125||sizing.GetProperty("nominalFinalThicknessM").GetDouble()!=.0078125||sizing.GetProperty("nominalMinimumThicknessM").GetDouble()!=.003125||sizing.GetProperty("actualThicknessVerified").GetBoolean())throw new InvalidOperationException("Invalid relative nominal layer receipt");
  var settings=expectedSettings["layerSettings"]!;
  settings["relativeSizes"]=true;settings["finalLayerThickness"]=.25;settings["minThickness"]=.1;settings["featureAngle"]=angle;
  var original=originalSnappyRequests["snappy-advanced"];
  var originalLayer=original.GetProperty("snappy").GetProperty("layerSettings");
  if(originalLayer.GetProperty("expansionRatio").GetDouble()!=1.2||originalLayer.GetProperty("finalLayerThickness").GetDouble()!=.25||originalLayer.GetProperty("minThickness").GetDouble()!=.1)throw new InvalidOperationException("Original relative controls changed");
  var originalDict=NativeCartesianMesh.BuildSnappy(original,NativeCartesianMesh.Build(original).Cells).Item1;
  var minToken=Regex.Match(originalDict,@"\bminThickness ([^;]+);");
  if(!minToken.Success)throw new InvalidOperationException("Original relative minimum missing");
  before=before.Replace("relativeSizes false;","relativeSizes true;",StringComparison.Ordinal).Replace("finalLayerThickness 0.00390625;","finalLayerThickness 0.25;",StringComparison.Ordinal).Replace("minThickness 0.0009765625;","minThickness "+minToken.Groups[1].Value+";",StringComparison.Ordinal).Replace("featureAngle 100;","featureAngle "+angle.ToString(CultureInfo.InvariantCulture)+";",StringComparison.Ordinal);
 }
 if(background!=expectedBackground||before!=after||source.Count!=surfaces.Count||source.Any(v=>!surfaces.TryGetValue(v.Key,out var bytes)||!v.Value.SequenceEqual(bytes))||
    !System.Text.Json.Nodes.JsonNode.DeepEquals(System.Text.Json.Nodes.JsonNode.Parse(cfg.GetProperty("snappy").GetRawText()),expectedSettings))
  throw new InvalidOperationException("Uniform layer diagnostic changed more than background axes");
 var dir=await Run(scenario,"snappyHexMesh",false,cfg);
 int cells=Cells(dir);
 string log=File.ReadAllText(Path.Combine(dir,"checkMesh.log")),generation=File.ReadAllText(Path.Combine(dir,"generation.log"));
 string quality=NativeCartesianMesh.QualityStatus(0,log);
 if(quality is not ("mesh-ok-reported" or "checks-failed")||NativeCartesianMesh.FinalMeshCellCount(0,log)!=cells)throw new InvalidOperationException("Uniform control quality/topology evidence missing");
 var requested=NativeCartesianMesh.RequestedSurfaceLayers(cfg);
 var layers=NativeCartesianMesh.FinalLayerEvidence(0,generation,requested);
 var zeroDisplacementEdges=NativeCartesianMesh.LayerZeroDisplacementEdges(0,generation);
 if(wall&&zeroDisplacementEdges!=(angle==60?192:0))throw new InvalidOperationException("Wall control edge constraints differ from the actual cuboid segmentation");
 var peakLowWeightFaces=NativeCartesianMesh.LayerPeakLowWeightFaces(0,generation);
 if(layers is null||requested.Count!=1)throw new InvalidOperationException("Uniform control layer table missing");
 var q=Path.Combine(dir,"nativeQuality");
 if(File.ReadAllText(q+".exit").Trim()!="0")throw new InvalidOperationException("Uniform control metric extraction failed");
 double[] ReadMetric(string metric)=>File.ReadLines(Path.Combine(q,metric+".csv")).Skip(1).Select((row,j)=>{
  var parts=row.Split(',');if(parts.Length!=2||int.Parse(parts[0],CultureInfo.InvariantCulture)!=j)throw new InvalidOperationException("Uniform control metric ID mismatch");
  double value=double.Parse(parts[1],CultureInfo.InvariantCulture);if(!double.IsFinite(value)||value<=0)throw new InvalidOperationException("Uniform control nonpositive metric");return value;
 }).ToArray();
 var volumes=ReadMetric("cellVolume");var areas=ReadMetric("faceArea");
 var boundary=File.ReadAllText(Path.Combine(dir,"constant","polyMesh","boundary"));
 var matches=Regex.Matches(boundary,@"(?m)^\s*flSurface_001\s*\{([^}]+)\}");
 if(matches.Count!=1)throw new InvalidOperationException("Uniform control missing or duplicate surface patch");
 var body=matches[0].Groups[1].Value;
 var facesMatch=Regex.Match(body,@"\bnFaces\s+(\d+)\s*;");var startMatch=Regex.Match(body,@"\bstartFace\s+(\d+)\s*;");
 if(!facesMatch.Success||!startMatch.Success)throw new InvalidOperationException("Uniform control patch range missing");
 int faceCount=int.Parse(facesMatch.Groups[1].Value,CultureInfo.InvariantCulture),start=int.Parse(startMatch.Groups[1].Value,CultureInfo.InvariantCulture);
 if(faceCount<=0||start<0||start>areas.Length-faceCount||volumes.Length!=cells)throw new InvalidOperationException("Uniform control topology mismatch");
 double volume=volumes.Sum(),patchArea=areas.Skip(start).Take(faceCount).Sum();
 bool geometryPreserved=Math.Abs(volume-.875)<=1e-8&&Math.Abs(patchArea-1.5)<=1e-8;
 bool positive=layers.Values.All(v=>v.AverageLayers>0&&v.ThicknessM>0);
 var evidence=new{cells,backgroundCells=background,quality,volume,patchArea,geometryPreserved,layers,zeroDisplacementEdges,peakLowWeightFaces,positiveExtrusion=positive,strictControlsIdentical=true,sourceBytesIdentical=true,changedBackgroundOnly=!targetControl&&!relativeControl,explicitBudget=targetControl?40000:20000,wall,faceCount,expectedRetained,nominalTargetsNotCoarser=targetControl||wall,relativeSizing=relativeControl,layerFeatureAngle=angle,nominalFinalThicknessM=relativeControl?.0078125:.00390625,localResolutionEquivalent=false,qualityCertified=false,physicalOwnerAcceptance=false};
 Console.WriteLine((wall?"WALL_LAYER_CONTROL "+variant+" ":relativeControl?"UNIFORM_RELATIVE_LAYER_CONTROL ":targetControl?"UNIFORM_TARGET_CONTROL ":"UNIFORM_LAYER_CONTROL ")+JsonSerializer.Serialize(evidence));
 File.WriteAllText(Path.Combine(dir,"recovery-evidence.json"),JsonSerializer.Serialize(evidence));
 // Diagnostic negative is useful; never turns the original strict gate green.
 if(!geometryPreserved)throw new InvalidOperationException("Uniform control changed analytic retained geometry");
 if(wall&&(faceCount!=1536||cells!=expectedRetained+(angle==100?faceCount:0)||quality!="mesh-ok-reported"||positive!=(angle==100)))
  throw new InvalidOperationException("Wall-aligned control quality, face count or retained layer signature mismatch");
 // The 60 degree wall run is a separate negative control. All existing
 // uniform targets and the original strict cases retain their assertions.
 if(targetControl&&(quality!="mesh-ok-reported"||!positive))throw new InvalidOperationException("Finer nominal target control failed strict quality or positive layer extrusion");
 return evidence;
});
}

// Independent multi-patch uniform control from production planner. Preserve
// original strict tests and exact original CAD/point. No local equivalence.
if(suite!="core"&&args.Length>3)await Scenario("snappy-multi-uniform-layer-control",async()=>{
 using var manifest=JsonDocument.Parse(File.ReadAllText(args[3]));
 ValidateRecoveryManifest(manifest.RootElement);
 var row=manifest.RootElement.EnumerateArray().Single(v=>v.GetProperty("name").GetString()=="snappy-multi-same-input-recovery");
 var control=row.GetProperty("multiUniformControl");var cfg=control.GetProperty("payload");
 var original=originalSnappyRequests["snappy-multi"];
 var (before,source)=NativeCartesianMesh.BuildSnappy(original,NativeCartesianMesh.Build(original).Cells);
 long background=NativeCartesianMesh.Build(cfg).Cells;
 var (after,surfaces)=NativeCartesianMesh.BuildSnappy(cfg,background);
 var requested=NativeCartesianMesh.RequestedSurfaceLayers(cfg);
 if(background!=13824||control.GetProperty("expectedRetainedBeforeLayers").GetInt64()!=13392||control.GetProperty("expectedRetainedVolume").GetDouble()!=.96875||control.GetProperty("localResolutionEquivalent").GetBoolean()||
    source.Count!=2||surfaces.Count!=2||source.Any(v=>!surfaces.TryGetValue(v.Key,out var bytes)||!v.Value.SequenceEqual(bytes))||
    !original.GetProperty("snappy").GetProperty("inside").EnumerateArray().Select(v=>v.GetDouble()).SequenceEqual(cfg.GetProperty("snappy").GetProperty("inside").EnumerateArray().Select(v=>v.GetDouble()))||
    Regex.Match(before,@"meshQualityControls\s*\{[^}]*\}").Value!=Regex.Match(after,@"meshQualityControls\s*\{[^}]*\}").Value||
    requested.Count!=2||requested.Values.Any(v=>v!=1)||!after.Contains("relativeSizes false;")||!after.Contains("finalLayerThickness 0.00390625;"))
  throw new InvalidOperationException("Multi-patch control input, layer or strict quality identity mismatch");
 var dir=await Run("snappy-multi-uniform-layer-control","snappyHexMesh",false,cfg);
 int cells=Cells(dir);
 string log=File.ReadAllText(Path.Combine(dir,"checkMesh.log")),generation=File.ReadAllText(Path.Combine(dir,"generation.log"));
 string quality=NativeCartesianMesh.QualityStatus(0,log);
 if(quality is not ("mesh-ok-reported" or "checks-failed")||NativeCartesianMesh.FinalMeshCellCount(0,log)!=cells)throw new InvalidOperationException("Multi-patch control quality/topology evidence missing");
 var layers=NativeCartesianMesh.FinalLayerEvidence(0,generation,requested);
 var q=Path.Combine(dir,"nativeQuality");
 if(File.ReadAllText(q+".exit").Trim()!="0")throw new InvalidOperationException("Multi-patch native metrics unavailable");
 double[] Metric(string metric)=>File.ReadLines(Path.Combine(q,metric+".csv")).Skip(1).Select((line,i)=>{
  var parts=line.Split(',');if(parts.Length!=2||int.Parse(parts[0],CultureInfo.InvariantCulture)!=i)throw new InvalidOperationException("Multi-patch metric ID mismatch");
  var value=double.Parse(parts[1],CultureInfo.InvariantCulture);if(!double.IsFinite(value)||value<=0)throw new InvalidOperationException("Multi-patch invalid metric");return value;
 }).ToArray();
 var volumes=Metric("cellVolume");var areas=Metric("faceArea");
 var boundary=File.ReadAllText(Path.Combine(dir,"constant","polyMesh","boundary"));
 var patchAreas=new Dictionary<string,double>();var patchFaces=new Dictionary<string,int>();
 foreach(var p in control.GetProperty("surfaceRows").EnumerateArray()){
  string name=p.GetProperty("name").GetString()!;
  if(!requested.ContainsKey(name)||p.GetProperty("area_m2").GetDouble()!=.375||p.GetProperty("expectedPatchFacesBeforeLayers").GetInt64()!=216)throw new InvalidOperationException("Multi-patch analytic identity mismatch");
  var matches=Regex.Matches(boundary,@"(?m)^\s*"+Regex.Escape(name)+@"\s*\{([^}]+)\}");
  if(matches.Count!=1)throw new InvalidOperationException("Multi-patch native boundary missing or duplicate");
  var body=matches[0].Groups[1].Value;
  var nf=Regex.Match(body,@"\bnFaces\s+(\d+)\s*;");var sf=Regex.Match(body,@"\bstartFace\s+(\d+)\s*;");
  if(!nf.Success||!sf.Success)throw new InvalidOperationException("Multi-patch boundary range missing");
  int n=int.Parse(nf.Groups[1].Value,CultureInfo.InvariantCulture),start=int.Parse(sf.Groups[1].Value,CultureInfo.InvariantCulture);
  if(n<=0||start<0||start>areas.Length-n||!patchAreas.TryAdd(name,areas.Skip(start).Take(n).Sum()))throw new InvalidOperationException("Multi-patch boundary range mismatch");
  patchFaces.Add(name,n);
 }
 double volume=volumes.Sum();
 bool geometryPreserved=volumes.Length==cells&&Math.Abs(volume-.96875)<=1e-8&&patchAreas.Count==2&&patchAreas.Values.All(v=>Math.Abs(v-.375)<=1e-8);
 bool positive=layers is not null&&layers.Count==2&&requested.Keys.All(k=>layers.TryGetValue(k,out var v)&&v.AverageLayers>0&&v.ThicknessM>0&&v.Faces==patchFaces[k]);
 var evidence=new{cells,backgroundCells=background,quality,volume,patchAreas,patchFaces,geometryPreserved,layers,positiveExtrusionEveryRequestedPatch=positive,peakLowWeightFaces=NativeCartesianMesh.LayerPeakLowWeightFaces(0,generation),sourceBytesIdentical=true,strictControlsIdentical=true,localResolutionEquivalent=false,qualityCertified=false,physicalOwnerAcceptance=false};
 Console.WriteLine("MULTI_UNIFORM_LAYER_CONTROL "+JsonSerializer.Serialize(evidence));
 File.WriteAllText(Path.Combine(dir,"recovery-evidence.json"),JsonSerializer.Serialize(evidence));
 if(!geometryPreserved||quality!="mesh-ok-reported"||!positive)throw new InvalidOperationException("Multi-patch control failed physical geometry, strict quality or positive extrusion");
 return evidence;
});
// A separate, direct blockMesh of the exterior domain. It does not run
// snappyHexMesh or imply that any previous failed snap case has passed.
if(suite=="core"&&args.Length>3){
 using var cases=JsonDocument.Parse(File.ReadAllText(args[3]));
 var controls=cases.RootElement[0].GetProperty("structuredControls");
 if(controls.GetArrayLength()!=2)throw new InvalidOperationException("Expected two direct exterior wall cases");
 foreach(string name in new[]{"direct-relative","direct-double"}){
  var row=controls.EnumerateArray().Single(x=>x.GetProperty("name").GetString()==name);
  await Scenario(name,async()=>{
   var cfg=row.GetProperty("payload");
   var (dict,count)=NativeCartesianMesh.Build(cfg);
   int expected=name=="direct-relative"?17856:22904;
   if(count!=expected||row.GetProperty("expectedCells").GetInt32()!=expected||cfg.TryGetProperty("snappy",out _))
    throw new InvalidOperationException("Unexpected direct mesh request");
   // Fixture coordinates and grading are binary exact in this comparison.
   string Body(string text)=>Regex.Replace(Regex.Replace(text[text.IndexOf("scale 1;",StringComparison.Ordinal)..],@"//[^\r\n]*",""),@"\s+","");
   if(Body(dict)!=Body(row.GetProperty("jsDictionary").GetString()!))throw new InvalidOperationException("Exported and executed dictionaries differ");
   foreach(var variant in new[]{"min","widthsM","maxCells","snappy","splitRegions","patch"}){
    var n=System.Text.Json.Nodes.JsonNode.Parse(cfg.GetRawText())!;
    if(variant=="maxCells")n["structuredWall"]!["maxCells"]=expected-1;
    else if(variant=="patch")n["structuredWall"]!["patch"]="xMin";
    else if(variant=="snappy"||variant=="splitRegions")n[variant]=true;
    else n["structuredWall"]![variant]![0]=.0375;
    try{NativeCartesianMesh.Build(JsonSerializer.SerializeToElement(n));throw new InvalidOperationException("Invalid structured wall was accepted: "+variant);}catch(ArgumentException){}
   }
   var dir=await Run(name,"blockMesh",false,cfg);
   CheckLog(dir,"checkMesh.log");
   if(Cells(dir)!=expected||NativeCartesianMesh.FinalMeshCellCount(0,File.ReadAllText(Path.Combine(dir,"checkMesh.log")))!=expected)
    throw new InvalidOperationException("Direct topology and checkMesh disagree");
   var mesh=Path.Combine(dir,"constant","polyMesh");var metrics=Path.Combine(dir,"nativeQuality");
   if(File.ReadAllText(metrics+".exit").Trim()!="0")throw new InvalidOperationException("Native quality extraction failed");
   double[] Metric(string key)=>File.ReadLines(Path.Combine(metrics,key+".csv")).Skip(1).Select((line,i)=>{
    var parts=line.Split(',');
    if(parts.Length!=2||int.Parse(parts[0],CultureInfo.InvariantCulture)!=i)throw new InvalidOperationException("Metric ID mismatch");
    var x=double.Parse(parts[1],CultureInfo.InvariantCulture);if(!double.IsFinite(x)||x<=0)throw new InvalidOperationException("Invalid native metric");return x;
   }).ToArray();
   var volumes=Metric("cellVolume");var areas=Metric("faceArea");var weights=Metric("faceWeight");
   var owner=ReadCellLabels(File.ReadAllText(Path.Combine(mesh,"owner")),"owner");
   var patch=Regex.Matches(File.ReadAllText(Path.Combine(mesh,"boundary")),@"(?m)^\s*flSurface_001\s*\{([^}]+)\}");
   if(patch.Count!=1||!Regex.IsMatch(patch[0].Groups[1].Value,@"\btype\s+wall\s*;"))throw new InvalidOperationException("Missing cavity wall");
   int PatchValue(string key)=>int.Parse(Regex.Match(patch[0].Groups[1].Value,@"\b"+key+@"\s+(\d+)\s*;").Groups[1].Value,CultureInfo.InvariantCulture);
   int start=PatchValue("startFace"),faces=PatchValue("nFaces");
   if(volumes.Length!=expected||areas.Length!=owner.Length||faces!=1536||start<0||start>areas.Length-faces||weights.Min()<.05)
    throw new InvalidOperationException("Invalid direct wall topology or interpolation weight");
   var distances=Enumerable.Range(start,faces).Select(i=>volumes[owner[i]]/areas[i]).ToArray();
   double volume=volumes.Sum(),area=areas.Skip(start).Take(faces).Sum();
   if(Math.Abs(volume-.875)>1e-8||Math.Abs(area-1.5)>1e-8||distances.Any(x=>Math.Abs(x-1.0/128)>1e-9))
    throw new InvalidOperationException("Direct wall volume, area or first-layer thickness changed");
   var proof=new{cells=count,volume,area,faces,minFaceWeight=weights.Min(),minWidthM=distances.Min(),maxWidthM=distances.Max(),snappyExecuted=false,solverReady=false};
   Console.WriteLine("DIRECT_WALL "+name+" "+JsonSerializer.Serialize(proof));return proof;
  });
 }
}
File.WriteAllText(Path.Combine(output,"summary.json"),JsonSerializer.Serialize(new{version,suite,scenarios=outcomes,engine="actual Foundation CLI",windowsWslTransportVerified=false},new JsonSerializerOptions{WriteIndented=true}));
var failed=outcomes.Where(x=>!(bool)x.Value.GetType().GetProperty("passed")!.GetValue(x.Value)!).Select(x=>x.Key).ToArray();
if(failed.Length>0)throw new InvalidOperationException("Actual Foundation "+version+" failed scenarios: "+string.Join(", ",failed));
Console.WriteLine("Actual OpenFOAM "+version+" "+suite+" mesh workflow PASS");
