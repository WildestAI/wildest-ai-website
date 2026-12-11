import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import artifact from "@/data/greeting-structural.json";
import fixture from "@/data/daily-driver-fixture.json";
import coverage from "@/data/daily-driver-acceptance-coverage.json";
import { useRef, useState, type KeyboardEvent } from "react";
import { ExternalLink, FileCode2, GitBranch, Info, Network, Quote } from "lucide-react";

const sampleDiffUrl = "/examples/greeting.diff";
const sampleBeforeBlobUrl = "/examples/greeting.before.py";
const sampleAfterBlobUrl = "/examples/greeting.after.py";
const sampleArtifactUrl = "/examples/greeting-structural.json";
const sampleStandaloneHtmlUrl = "/examples/greeting-structural.html";
const fixtureManifestUrl = "/examples/daily-driver-fixture.json";
const reviewerTaskProtocolUrl = "/examples/daily-driver-review-task.json";
const acceptanceCoverageUrl = "/examples/daily-driver-acceptance-coverage.json";
const schemaUrl = `https://github.com/WildestAI/wild/blob/${fixture.source.commit}/diffgraph/schema/diffgraph-v2.schema.json`;

type Selection = "file" | "symbol" | "relationship";

const topologySelections: Selection[] = ["file", "relationship", "symbol"];

type GitBlobProvenance = {
  old_oid: string;
  new_oid: string;
  old_mode: string;
  new_mode: string;
};

function readGitBlobProvenance(file: typeof artifact.files[number]): GitBlobProvenance | undefined {
  const detail = file.evidence.find((entry) => entry.kind === "git_diff_name_status")?.detail;
  if (!detail) return undefined;

  try {
    const parsed: unknown = JSON.parse(detail);
    if (
      typeof parsed === "object" && parsed !== null &&
      "old_oid" in parsed && typeof parsed.old_oid === "string" &&
      "new_oid" in parsed && typeof parsed.new_oid === "string" &&
      "old_mode" in parsed && typeof parsed.old_mode === "string" &&
      "new_mode" in parsed && typeof parsed.new_mode === "string"
    ) {
      return parsed as GitBlobProvenance;
    }
  } catch {
    // The proof remains usable when an older fixture has no machine-readable provenance.
  }

  return undefined;
}

const DiffGraphProof = () => {
  const [selection, setSelection] = useState<Selection>("symbol");
  const topologyControlRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const measuredCriteria = coverage.criteria.filter((criterion) => criterion.status === "baseline-evidence");
  const incompleteCriteria = coverage.criteria.filter((criterion) => criterion.status !== "baseline-evidence");
  const file = artifact.files[0];
  const symbol = artifact.symbols[0];
  const relationship = artifact.relationships[0];
  const blobProvenance = readGitBlobProvenance(file);
  const comparisonInput = artifact.diff_ref.kind === "unstaged"
    ? "Working tree vs index (no commit range)"
    : `${artifact.diff_ref.base_ref ?? "unresolved base"} → ${artifact.diff_ref.head_ref ?? "unresolved head"}`;
  const selected = selection === "file" ? file : selection === "symbol" ? symbol : relationship;
  const evidence = selected.evidence[0];
  const sourceRange = evidence.line_start
    ? `${evidence.file ?? file.path}:${evidence.line_start}${evidence.line_end && evidence.line_end !== evidence.line_start ? `-${evidence.line_end}` : ""}`
    : evidence.file ?? file.path;
  const sourceEvidenceUrl = evidence.kind === "ast_parse" ? sampleAfterBlobUrl : sampleDiffUrl;
  const sourceEvidenceLabel = evidence.kind === "ast_parse" ? "Git post-image" : "Textual diff";
  const selectTopologyItem = (nextSelection: Selection) => setSelection(nextSelection);
  const handleTopologyKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentSelection: Selection) => {
    // Keep browser and assistive-technology modified key gestures available.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const currentIndex = topologySelections.indexOf(currentSelection);
    let nextIndex: number | undefined;

    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = topologySelections.length - 1;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") nextIndex = (currentIndex + 1) % topologySelections.length;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + topologySelections.length) % topologySelections.length;
    if (nextIndex === undefined) return;

    event.preventDefault();
    selectTopologyItem(topologySelections[nextIndex]);
    topologyControlRefs.current[nextIndex]?.focus();
  };

  return (
    <section className="py-20 bg-secondary/30" aria-labelledby="diffgraph-proof-title">
      <div className="container mx-auto px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
            <div>
              <Badge variant="outline" className="mb-4"><Network className="h-4 w-4 mr-2" /> Static, local proof</Badge>
              <h2 id="diffgraph-proof-title" className="text-3xl md:text-4xl font-bold mb-3">A real structural DiffGraph artifact</h2>
              <p className="text-muted-foreground max-w-3xl">
                This sanitized Python change is rendered from a checked-in DiffGraph v{artifact.schema_version} artifact. It makes no network requests and contains no AI-generated relationships.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" size="sm" asChild><a href={sampleArtifactUrl}><FileCode2 className="mr-2 h-4 w-4" /> View artifact</a></Button>
              <Button variant="outline" size="sm" asChild><a href={sampleStandaloneHtmlUrl}><Network className="mr-2 h-4 w-4" /> Open standalone graph</a></Button>
              <Button variant="outline" size="sm" asChild><a href={sampleDiffUrl}><GitBranch className="mr-2 h-4 w-4" /> View textual diff</a></Button>
              <Button variant="outline" size="sm" asChild><a href={sampleBeforeBlobUrl}><FileCode2 className="mr-2 h-4 w-4" /> View Git pre-image</a></Button>
              <Button variant="outline" size="sm" asChild><a href={sampleAfterBlobUrl}><FileCode2 className="mr-2 h-4 w-4" /> View Git post-image</a></Button>
              <Button variant="outline" size="sm" asChild><a href={fixtureManifestUrl}><Info className="mr-2 h-4 w-4" /> View fixture manifest</a></Button>
              <Button variant="outline" size="sm" asChild><a href={reviewerTaskProtocolUrl}><Info className="mr-2 h-4 w-4" /> View review protocol</a></Button>
              <Button variant="outline" size="sm" asChild><a href={acceptanceCoverageUrl}><Info className="mr-2 h-4 w-4" /> View evidence coverage</a></Button>
            </div>
          </div>

          <Card className="bg-background/80 border-border/50 mb-6">
            <CardHeader className="space-y-3">
              <CardTitle className="text-xl">Interactive topology</CardTitle>
              <p className="text-sm text-muted-foreground">
                Select a node or relationship to inspect its source evidence. Keyboard users can tab to the topology, use Arrow keys, Home, or End to move between items, and activate controls with Enter or Space.
              </p>
            </CardHeader>
            <CardContent className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,.8fr)] gap-6">
              <div className="rounded-lg border border-border bg-muted/30 p-5" role="group" aria-label="DiffGraph topology">
                <div className="flex flex-col items-center gap-3 text-center">
                  <button ref={(element) => { topologyControlRefs.current[0] = element; }} type="button" onClick={() => selectTopologyItem("file")} onKeyDown={(event) => handleTopologyKeyDown(event, "file")} aria-pressed={selection === "file"} aria-controls="selected-diffgraph-evidence" className={`w-full max-w-sm rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selection === "file" ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-accent"}`}>
                    <span className="block text-xs text-muted-foreground">Changed file</span><span className="font-mono text-sm font-semibold">{file.path}</span>
                  </button>
                  <div className="h-8 border-l-2 border-dashed border-primary/60" aria-hidden="true" />
                  <button ref={(element) => { topologyControlRefs.current[1] = element; }} type="button" onClick={() => selectTopologyItem("relationship")} onKeyDown={(event) => handleTopologyKeyDown(event, "relationship")} aria-pressed={selection === "relationship"} aria-controls="selected-diffgraph-evidence" className={`rounded-full border px-3 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selection === "relationship" ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-accent"}`}>{relationship.kind}</button>
                  <div className="h-8 border-l-2 border-dashed border-primary/60" aria-hidden="true" />
                  <button ref={(element) => { topologyControlRefs.current[2] = element; }} type="button" onClick={() => selectTopologyItem("symbol")} onKeyDown={(event) => handleTopologyKeyDown(event, "symbol")} aria-pressed={selection === "symbol"} aria-controls="selected-diffgraph-evidence" className={`w-full max-w-sm rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selection === "symbol" ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-accent"}`}>
                    <span className="block text-xs text-muted-foreground">Changed {symbol.kind}</span><span className="font-mono text-sm font-semibold">{symbol.qualified_name}()</span>
                  </button>
                </div>
              </div>
              <aside id="selected-diffgraph-evidence" className="rounded-lg border border-border bg-background p-5" aria-live="polite" aria-label="Selected DiffGraph evidence">
                <div className="flex items-center gap-2 mb-3"><Info className="h-4 w-4 text-primary" /><h3 className="font-semibold">Selected evidence</h3></div>
                <p className="text-sm font-medium mb-2">{"name" in selected ? selected.name : selected.kind}</p>
                <dl className="space-y-3 text-sm text-muted-foreground">
                  <div><dt className="font-medium text-foreground">Analysis source</dt><dd>{selected.analysis_source}</dd></div>
                  <div><dt className="font-medium text-foreground">Evidence</dt><dd>{evidence.kind} — <a className="text-primary hover:underline" href={sourceEvidenceUrl} aria-label={`${sourceEvidenceLabel}: ${sourceRange}`}>{sourceRange}</a> <span aria-hidden="true">·</span> <a className="text-primary hover:underline" href={sampleDiffUrl}>View textual diff</a></dd></div>
                  <div><dt className="font-medium text-foreground">Schema / generator</dt><dd>v{artifact.schema_version} / wild {artifact.wild_version}</dd></div>
                  <div><dt className="font-medium text-foreground">Artifact SHA-256</dt><dd><code className="break-all text-xs">{fixture.artifact.files.artifact.sha256}</code></dd></div>
                  <div><dt className="font-medium text-foreground">Standalone report SHA-256</dt><dd><code className="break-all text-xs">{fixture.artifact.files.standaloneHtml.sha256}</code></dd></div>
                  <div><dt className="font-medium text-foreground">Diff SHA-256</dt><dd><code className="break-all text-xs">{fixture.artifact.files.diff.sha256}</code></dd></div>
                  <div><dt className="font-medium text-foreground">Generated</dt><dd>{artifact.generated_at}</dd></div>
                  <div><dt className="font-medium text-foreground">Input</dt><dd>{comparisonInput}; Python</dd></div>
                  {blobProvenance && <div><dt className="font-medium text-foreground">Immutable Git blobs</dt><dd className="space-y-1"><span className="block">Pre-image <a className="text-primary hover:underline" href={sampleBeforeBlobUrl}><code className="break-all text-xs">{blobProvenance.old_oid}</code></a> <span className="text-xs">({blobProvenance.old_mode})</span></span><span className="block">Post-image <a className="text-primary hover:underline" href={sampleAfterBlobUrl}><code className="break-all text-xs">{blobProvenance.new_oid}</code></a> <span className="text-xs">({blobProvenance.new_mode})</span></span></dd></div>}
                </dl>
                <div className="mt-5 rounded-md border border-border bg-muted/40 p-3 text-sm">
                  <div className="flex items-center gap-2 font-medium text-foreground"><Quote className="h-4 w-4 text-primary" /> Source evidence</div>
                  {"snippet" in evidence && evidence.snippet ? (
                    <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-background p-2 font-mono text-xs text-foreground">{evidence.snippet}</pre>
                  ) : (
                    <p className="mt-2 text-muted-foreground">This selected evidence is backed by the parser finding at {sourceRange}.</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                    <a className="inline-flex text-primary hover:underline" href={sampleBeforeBlobUrl}>View Git pre-image</a>
                    <a className="inline-flex text-primary hover:underline" href={sampleAfterBlobUrl}>View Git post-image</a>
                    <a className="inline-flex text-primary hover:underline" href={sampleDiffUrl}>Open the checked-in textual diff</a>
                  </div>
                </div>
                <a href={schemaUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm text-primary hover:underline mt-5">View schema <ExternalLink className="ml-1 h-4 w-4" /></a>
              </aside>
            </CardContent>
          </Card>

          <Card className="bg-background/80 border-border/50">
            <CardContent className="pt-6 text-sm text-muted-foreground">
              <p><span className="font-medium text-foreground">Versioned fixture:</span> {fixture.fixtureVersion} documents checked-in Git pre/post blobs, a sanitized diff, and artifact from the pinned CLI source revision, schema v{fixture.artifact.schemaVersion}, and SHA-256 digests.</p>
              <p className="mt-2">It is a static AI-off structural baseline, not an end-to-end benchmark. Install, extension, provider, recovery, timing, and reviewer-task measurements remain unreported. The linked review protocol is a static, no-network task template—not a completed reviewer study.</p>
              <div className="mt-4 rounded-md border border-border bg-muted/40 p-4" aria-labelledby="evidence-status-title">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id="evidence-status-title" className="font-medium text-foreground">Daily-driver evidence status</h3>
                  <span className="text-xs">{measuredCriteria.length} documented · {incompleteCriteria.length} still incomplete</span>
                </div>
                <p className="mt-2">Only checked-in baseline evidence is presented as documented. The remaining criteria have not been measured end to end.</p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {coverage.criteria.map((criterion) => (
                    <li key={criterion.id} className="rounded border border-border bg-background px-3 py-2">
                      <span className="font-medium text-foreground">{criterion.status === "baseline-evidence" ? "Documented" : criterion.status === "protocol-only" ? "Protocol only" : "Not measured"}</span>
                      <span className="block text-xs">{criterion.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a className="mt-3 inline-flex text-primary hover:underline" href={fixture.source.commitUrl} target="_blank" rel="noopener noreferrer">Verify pinned CLI source revision <ExternalLink className="ml-1 h-4 w-4" /></a>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default DiffGraphProof;
