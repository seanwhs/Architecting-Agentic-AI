import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";

const BASE = import.meta.env.BASE_URL.endsWith("/")
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

const DOWNLOADS = [
  { name: "Main Book (PDF)", file: "content/main-book.pdf", kind: "PDF · 79 pages" },
  { name: "Main Book (DOCX)", file: "content/main-book.docx", kind: "Word source" },
  { name: "Companion Workbook (PDF)", file: "content/companion-workbook.pdf", kind: "PDF · 24 pages" },
  { name: "Companion Workbook (DOCX)", file: "content/companion-workbook.docx", kind: "Word source" },
  { name: "Slide Deck (PDF)", file: "content/slide-deck.pdf", kind: "PDF · 26 slides" },
  { name: "Slide Deck (PPTX)", file: "content/slide-deck.pptx", kind: "PowerPoint, with speaker notes" },
  { name: "Trainer Guide (PDF)", file: "content/trainer-guide.pdf", kind: "PDF · 8 pages" },
  { name: "Trainer Guide (DOCX)", file: "content/trainer-guide.docx", kind: "Word source" },
  { name: "Student Guide (PDF)", file: "content/student-guide.pdf", kind: "PDF · 6 pages" },
  { name: "Student Guide (DOCX)", file: "content/student-guide.docx", kind: "Word source" },
];

export default function DownloadsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-bold text-sky-300">Downloads</h1>
      <p className="mb-4 text-sm text-slate-400">
        Every artifact of the ecosystem, free under MIT (code) and CC BY-SA 4.0 (docs & media). Draft Edition labels
        mark content under review — the content itself is complete.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DOWNLOADS.map((d) => (
          <Card key={d.name}>
            <CardHeader>
              <CardTitle className="text-sm">{d.name}</CardTitle>
              <Badge variant="muted">{d.kind}</Badge>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <a href={`${BASE}${d.file}`} download>
                  ⬇ Download
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Source repository (this site)</CardTitle>
            <Badge variant="teal">MIT + CC BY-SA 4.0</Badge>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-400">
              Clone the repo for app source, portal source, tutorials, audit scripts and CI workflow.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
