import Link from "next/link";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { NavLinks } from "@/components/NavLinks";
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
  return <WorkspaceShell name="Design preview" label={label} home="/dev/design" navigation={<NavLinks label="Preview" items={[{ href: "/dev/design?view=client", label: "Client view", icon: "briefcase" }, { href: "/dev/design?view=worker", label: "Freelancer view", icon: "image" }, { href: "/dev/design?view=admin", label: "Console view", icon: "layers" }]} />}>
    <div className="space-y-8">
      <Alert>Design preview · Example content only. No real account or project data.</Alert>
      <div className="workspace-banner"><div><h1>{admin ? "Work queue" : worker ? "Welcome back, Aditi" : "Projects"}</h1><p className="text-muted mt-1 text-sm">{worker ? "Open projects in your categories are in your feed." : admin ? "3 items waiting, none overdue." : "4 projects, 1 still in draft."}</p></div>{!admin ? <Link className="action-link" href="/dev/design">{worker ? "Browse projects" : "New project"}</Link> : null}</div>
      <dl className="workspace-stats">{["In progress","Ready to review","Completed","Saved drafts"].map((label,i)=><div className="workspace-stat" key={label}><dt>{label}</dt><dd>{[2,1,8,1][i]}</dd></div>)}</dl>
      {worker ? <section className="space-y-4"><h2>Project opportunities</h2><JobFeed jobs={[{id:"preview",title:"Build a fresh visual identity for a coffee brand",categoryId:null,categoryName:"Design & branding",budgetPaise:350000,deadlineAt:null,publishedAt:null,optInCount:2,client:{displayName:"Example studio",rating:null,jobsCompleted:0},optedIn:false},{id:"preview-two",title:"Bring a pitch deck to life",categoryId:null,categoryName:"Presentations",budgetPaise:250000,deadlineAt:null,publishedAt:null,optInCount:0,client:{displayName:"Example client",rating:null,jobsCompleted:0},optedIn:false}]} /></section> : <section className="space-y-4"><h2>{admin ? "Example queue cards" : "Your projects"}</h2><ProjectBrowser jobs={[{id:"preview",title:"A new visual identity for our next chapter",status:"open",budgetPaise:350000,deadlineAt:null,updatedAt:"2026-09-27",optInCount:0,categoryName:"Design & branding",postedAsOther:false,assignedWorkerId:null},{id:"preview-two",title:"Presentation design for the autumn launch",status:"completed",budgetPaise:250000,deadlineAt:null,updatedAt:"2026-09-27",optInCount:0,categoryName:"Presentations",postedAsOther:false,assignedWorkerId:null}]} /></section>}
      <EmptyState title="No projects yet" description="Post your first project. It is free, and you only pay when you hire someone." href="/dev/design" action="Post a project" />
      <section className="job-post-form space-y-6"><h2>Form design preview</h2><TextField name="previewTitle" label="Project title" placeholder="e.g. Redesign a 12-slide pitch deck" /><TextArea name="previewBrief" label="Brief" hint="What you need, the format, and anything the freelancer should know." rows={4}/><Alert tone="success">Draft saved.</Alert><Button disabled>Preview only</Button></section>
    </div>
  </WorkspaceShell>;
}
