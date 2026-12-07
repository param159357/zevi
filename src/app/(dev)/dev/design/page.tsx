import Link from "next/link";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { ProjectBrowser } from "@/components/jobs/ProjectBrowser";
import { JobFeed } from "@/components/matching/JobFeed";
import { EmptyState } from "@/components/ui/EmptyState";
import { Alert } from "@/components/ui/Alert";
import { TextField } from "@/components/ui/TextField";
import { TextArea } from "@/components/ui/TextArea";
import { Button } from "@/components/ui/Button";

// Static fixtures only. The parent dev layout returns 404 in production.
export default async function DesignPreview({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const {view} = await searchParams;
  const worker = view === "worker";
  const admin = view === "admin";
  const label = admin ? "Admin console" : worker ? "Freelancer workspace" : "Client workspace";
  return <WorkspaceShell name="Design preview" label={label} home="/dev/design" navigation={<nav aria-label="Preview navigation"><ul className="workspace-links">
    {[["client","Client overview"],["worker","Freelancer overview"],["admin","Admin console"]].map(([key,title]) => <li key={key}><Link href={`/dev/design?view=${key}`} aria-current={(view ?? "client") === key ? "page" : undefined}>{title}</Link></li>)}
  </ul></nav>}>
    <div className="space-y-8">
      <Alert>Design preview · Example content only. No real account or project data.</Alert>
      <div className="workspace-banner"><div><p className="workspace-eyebrow">{worker ? "YOUR NEXT CHAPTER STARTS HERE" : admin ? "A CLEARER VIEW OF WHAT NEEDS YOU" : "YOUR IDEAS, IN GOOD HANDS"}</p><h1>{admin ? "Your work queue." : worker ? "Make room for great work." : "Welcome to your workspace."}</h1><p className="text-muted mt-3 text-sm">{worker ? "Discover opportunities, share your talent, and keep every project moving." : "A little clarity. A lot of possibility. Everything you need, in one place."}</p></div></div>
      <dl className="workspace-stats">{["In progress","Ready to review","Completed","Saved drafts"].map((label,i)=><div className="workspace-stat" key={label}><dt>{label}</dt><dd>{[2,1,8,1][i]}</dd></div>)}</dl>
      {worker ? <section className="space-y-4"><h2>Project opportunities</h2><JobFeed jobs={[{id:"preview",title:"Build a fresh visual identity for a coffee brand",categoryId:null,categoryName:"Design & branding",budgetPaise:350000,deadlineAt:null,publishedAt:null,optInCount:2,client:{displayName:"Example studio",rating:null,jobsCompleted:0},optedIn:false},{id:"preview-two",title:"Bring a pitch deck to life",categoryId:null,categoryName:"Presentations",budgetPaise:250000,deadlineAt:null,publishedAt:null,optInCount:0,client:{displayName:"Example client",rating:null,jobsCompleted:0},optedIn:false}]} /></section> : <section className="space-y-4"><h2>{admin ? "Example queue cards" : "Your projects"}</h2><ProjectBrowser jobs={[{id:"preview",title:"A new visual identity for our next chapter",status:"open",budgetPaise:350000,deadlineAt:null,updatedAt:"2026-09-27",optInCount:0,categoryName:"Design & branding",postedAsOther:false,assignedWorkerId:null},{id:"preview-two",title:"Presentation design for the autumn launch",status:"completed",budgetPaise:250000,deadlineAt:null,updatedAt:"2026-09-27",optInCount:0,categoryName:"Presentations",postedAsOther:false,assignedWorkerId:null}]} /></section>}
      <EmptyState title="Let’s bring that idea to life." description="Your next project starts with a clear brief and the right people." />
      <section className="job-post-form space-y-6"><h2>Form design preview</h2><TextField name="previewTitle" label="Project title" placeholder="Give your next idea a name" /><TextArea name="previewBrief" label="Tell us about your project" hint="Share your goals, deliverables, and anything your collaborator should know." rows={4}/><Alert tone="success">A clear brief helps great work happen.</Alert><Button disabled>Preview only</Button></section>
    </div>
  </WorkspaceShell>;
}
