"use client"

import { useState, useMemo } from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  Save, Plus, Trash2, Loader2, User, FileText, 
  Grid, Briefcase, GraduationCap, Code2, Award 
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

const profileSchema = z.object({
  // Personal Info
  full_name: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  location: z.string().optional(),
  headline: z.string().optional(),
  linkedin_url: z.string().optional(),
  github_url: z.string().optional(),
  website: z.string().optional(),

  // Summary
  professional_summary: z.string().optional(),
  
  // Skills
  skills: z.array(z.object({ skill_name: z.string() })).optional(),
  
  // Experience
  work_experience: z.array(z.object({
    id: z.string().optional(),
    company_name: z.string(),
    job_title: z.string(),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    responsibilities: z.array(z.string()).optional()
  })).optional(),
  
  // Education
  education: z.array(z.object({
    id: z.string().optional(),
    institution: z.string(),
    degree: z.string(),
    start_date: z.string().optional(),
    end_date: z.string().optional()
  })).optional(),
  
  // Projects
  projects: z.array(z.object({
    id: z.string().optional(),
    project_name: z.string(),
    description: z.string().optional(),
    link: z.string().optional()
  })).optional()
})

type ProfileFormValues = z.infer<typeof profileSchema>

const TABS = [
  { id: "personal", label: "Personal", icon: User },
  { id: "summary", label: "Summary", icon: FileText },
  { id: "skills", label: "Skills", icon: Grid },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "projects", label: "Projects", icon: Code2 },
]

export function ProfileForm({ initialData }: { initialData: Record<string, any> }) {
  const [activeTab, setActiveTab] = useState("personal")
  const [isSaving, setIsSaving] = useState(false)

  const profile = initialData?.profile || {}
  const resume = (initialData?.resumes as Record<string, any>[])?.[0] || {}

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile.full_name || "",
      email: profile.email || "",
      phone: profile.phone || "",
      location: profile.location || "",
      headline: profile.headline || "",
      linkedin_url: profile.linkedin_url || "",
      github_url: profile.github_url || "",
      website: profile.website || "",
      
      professional_summary: resume.professional_summary || "",
      skills: (initialData?.skills as { skill_name: string }[]) || [],
      work_experience: (initialData?.work_experience as any[])?.map((w) => ({
        ...w,
        company_name: w.company_name as string,
        job_title: w.job_title as string,
        responsibilities: (w.responsibilities as string[]) || []
      })) || [],
      education: (initialData?.education as { institution: string, degree: string }[]) || [],
      projects: (initialData?.projects as any[])?.map((p) => ({
        ...p,
        project_name: p.project_name as string,
      })) || []
    },
  })

  const { watch } = form
  const formValues = watch()

  // Calculate completeness
  const completeness = useMemo(() => {
    const scores = {
      personal: 0,
      summary: 0,
      skills: 0,
      experience: 0,
      education: 0,
      projects: 0
    }

    // Personal (out of 5 fields)
    let pCount = 0
    if (formValues.full_name) pCount++
    if (formValues.email) pCount++
    if (formValues.phone) pCount++
    if (formValues.location) pCount++
    if (formValues.headline) pCount++
    scores.personal = Math.round((pCount / 5) * 100)

    // Summary
    scores.summary = (formValues.professional_summary && formValues.professional_summary.length > 20) ? 100 : 0

    // Skills
    scores.skills = (formValues.skills && formValues.skills.length > 0) ? 100 : 0

    // Experience
    scores.experience = (formValues.work_experience && formValues.work_experience.length > 0) ? 100 : 0

    // Education
    scores.education = (formValues.education && formValues.education.length > 0) ? 100 : 0

    // Projects
    scores.projects = (formValues.projects && formValues.projects.length > 0) ? 100 : 0

    const totalScore = Math.round(
      (scores.personal + scores.summary + scores.skills + scores.experience + scores.education + scores.projects) / 6
    )

    return { scores, totalScore }
  }, [formValues])

  const { fields: expFields, append: appendExp, remove: removeExp } = useFieldArray({ control: form.control, name: "work_experience" })
  const { fields: eduFields, append: appendEdu, remove: removeEdu } = useFieldArray({ control: form.control, name: "education" })
  const { fields: projFields, append: appendProj, remove: removeProj } = useFieldArray({ control: form.control, name: "projects" })
  const { fields: skillFields, append: appendSkill, remove: removeSkill } = useFieldArray({ control: form.control, name: "skills" })

  async function onSubmit(data: ProfileFormValues) {
    if (!resume.id) {
      toast.error("Please upload a resume first to edit profile")
      return
    }
    
    setIsSaving(true)
    try {
      const { updateProfile } = await import("@/app/actions/profile")
      await updateProfile(resume.id, data)
      toast.success("Profile saved successfully!")
    } catch (err: any) {
      console.error(err)
      toast.error(err.message || "Failed to save profile")
    } finally {
      setIsSaving(false)
    }
  }

  // Circular Progress component
  const CircularProgress = ({ percentage }: { percentage: number }) => {
    const radius = 45;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative flex items-center justify-center">
        <svg className="transform -rotate-90 w-32 h-32">
          {/* Background circle */}
          <circle
            cx="64"
            cy="64"
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            fill="transparent"
            className="text-muted/40"
          />
          {/* Progress circle */}
          <circle
            cx="64"
            cy="64"
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-in-out text-primary"
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-foreground tracking-tight">{percentage}%</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Complete</span>
        </div>
      </div>
    );
  };

  const ProgressLine = ({ label, percentage }: { label: string, percentage: number }) => (
    <div className="flex items-center justify-between text-xs py-3 border-b border-border/40 last:border-0">
      <span className="font-semibold text-muted-foreground hover:text-foreground transition-colors">{label}</span>
      <div className="flex items-center gap-3">
        <div className="w-28 h-1.5 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-primary to-emerald-500 rounded-full transition-all duration-700" 
            style={{ width: `${percentage}%` }}
          />
        </div>
        <span className="w-8 text-right font-bold text-emerald-500 dark:text-primary">{percentage}%</span>
      </div>
    </div>
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl mx-auto pb-20">
      
      {/* LEFT COLUMN: PROFILE COMPLETENESS */}
      <div className="lg:col-span-4 space-y-6">
        <div className="rounded-2xl border border-border bg-linear-to-b from-card to-card/50 p-6 shadow-xl backdrop-blur-xs">
          <h3 className="font-extrabold text-lg tracking-tight mb-2">Profile completeness</h3>
          <p className="text-sm text-muted-foreground mb-8">
            {completeness.totalScore === 100 
              ? "Amazing! Your profile is fully complete." 
              : "Almost there — fill in a few more details to stand out."}
          </p>
          
          <div className="flex flex-col items-center justify-center mb-6">
            <CircularProgress percentage={completeness.totalScore} />
            
            <div className="mt-6 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border border-emerald-500/20 shadow-inner">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              {completeness.totalScore > 80 ? "Strong profile" : "Needs attention"}
            </div>
          </div>

          <div className="mt-8 border-t border-border pt-4">
            <ProgressLine label="Personal info" percentage={completeness.scores.personal} />
            <ProgressLine label="Summary" percentage={completeness.scores.summary} />
            <ProgressLine label="Skills" percentage={completeness.scores.skills} />
            <ProgressLine label="Experience" percentage={completeness.scores.experience} />
            <ProgressLine label="Education" percentage={completeness.scores.education} />
            <ProgressLine label="Projects" percentage={completeness.scores.projects} />
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: TABS & FORM */}
      <div className="lg:col-span-8">
        <form onSubmit={form.handleSubmit(onSubmit)}>
          
          {/* TABS NAVIGATION */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-border pb-px mb-8 scrollbar-hide">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3.5 text-sm font-semibold transition-all duration-200 border-b-2 whitespace-nowrap outline-none",
                    isActive 
                      ? "border-primary text-primary" 
                      : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                  )}
                >
                  <Icon className={cn("size-4", isActive ? "text-primary" : "text-muted-foreground")} />
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* TAB CONTENTS */}
          <div className="space-y-6">
            
            {/* PERSONAL TAB */}
            {activeTab === "personal" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Full Name</Label>
                  <Input {...form.register("full_name")} className="h-11 bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground" />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Email</Label>
                  <Input {...form.register("email")} type="email" className="h-11 bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground" />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Phone</Label>
                  <Input {...form.register("phone")} className="h-11 bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground" />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Location</Label>
                  <Input {...form.register("location")} className="h-11 bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground" />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Headline</Label>
                  <Input {...form.register("headline")} className="h-11 bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground" />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">LinkedIn URL</Label>
                  <Input {...form.register("linkedin_url")} className="h-11 bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground" />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">GitHub URL</Label>
                  <Input {...form.register("github_url")} className="h-11 bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground" />
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Website</Label>
                  <Input {...form.register("website")} className="h-11 bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground" />
                </div>
              </div>
            )}

            {/* SUMMARY TAB */}
            {activeTab === "summary" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="space-y-2">
                  <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Professional Summary</Label>
                  <Textarea 
                    {...form.register("professional_summary")}
                    className="min-h-[220px] bg-muted/20 border-border focus-visible:ring-primary/15 rounded-xl text-foreground"
                    placeholder="Briefly describe your professional background..."
                  />
                </div>
              </div>
            )}

            {/* SKILLS TAB */}
            {activeTab === "skills" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => appendSkill({ skill_name: "" })} className="rounded-xl border-border hover:bg-muted">
                    <Plus className="size-4 mr-2" /> Add Skill
                  </Button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {skillFields.map((field, index) => (
                    <div key={field.id} className="flex items-center gap-2 bg-muted/20 border border-border p-2 rounded-xl focus-within:ring-2 focus-within:ring-primary/15 focus-within:border-primary/50 transition-all duration-200">
                      <Input 
                        {...form.register(`skills.${index}.skill_name`)}
                        className="h-8 border-none bg-transparent focus-visible:ring-0 px-2 focus:ring-0 focus:border-none focus:outline-none shadow-none"
                        placeholder="Skill..."
                      />
                      <Button type="button" variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 rounded-lg transition-colors" onClick={() => removeSkill(index)}>
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* EXPERIENCE TAB */}
            {activeTab === "experience" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => appendExp({ company_name: "", job_title: "" })} className="rounded-xl border-border hover:bg-muted">
                    <Plus className="size-4 mr-2" /> Add Experience
                  </Button>
                </div>
                {expFields.map((field, index) => (
                  <div key={field.id} className="p-6 rounded-2xl border border-border bg-card/50 hover:bg-card transition-colors relative group shadow-xs">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-4 right-4 text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-lg"
                      onClick={() => removeExp(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Company Name</Label>
                        <Input {...form.register(`work_experience.${index}.company_name`)} className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Job Title</Label>
                        <Input {...form.register(`work_experience.${index}.job_title`)} className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Start Date</Label>
                        <Input {...form.register(`work_experience.${index}.start_date`)} placeholder="e.g. Jan 2020" className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">End Date</Label>
                        <Input {...form.register(`work_experience.${index}.end_date`)} placeholder="e.g. Present" className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* EDUCATION TAB */}
            {activeTab === "education" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => appendEdu({ institution: "", degree: "" })} className="rounded-xl border-border hover:bg-muted">
                    <Plus className="size-4 mr-2" /> Add Education
                  </Button>
                </div>
                {eduFields.map((field, index) => (
                  <div key={field.id} className="p-6 rounded-2xl border border-border bg-card/50 hover:bg-card transition-colors relative group shadow-xs">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-4 right-4 text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-lg"
                      onClick={() => removeEdu(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Institution</Label>
                        <Input {...form.register(`education.${index}.institution`)} className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Degree</Label>
                        <Input {...form.register(`education.${index}.degree`)} className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Start Date</Label>
                        <Input {...form.register(`education.${index}.start_date`)} className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">End Date</Label>
                        <Input {...form.register(`education.${index}.end_date`)} className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PROJECTS TAB */}
            {activeTab === "projects" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => appendProj({ project_name: "" })} className="rounded-xl border-border hover:bg-muted">
                    <Plus className="size-4 mr-2" /> Add Project
                  </Button>
                </div>
                {projFields.map((field, index) => (
                  <div key={field.id} className="p-6 rounded-2xl border border-border bg-card/50 hover:bg-card transition-colors relative shadow-xs">
                    <h4 className="font-bold tracking-tight mb-4 text-base text-foreground">Project {index + 1}</h4>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-4 right-4 text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-lg"
                      onClick={() => removeProj(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Name</Label>
                        <Input {...form.register(`projects.${index}.project_name`)} className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">URL</Label>
                        <Input {...form.register(`projects.${index}.link`)} className="bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Description</Label>
                        <Textarea {...form.register(`projects.${index}.description`)} className="min-h-[100px] bg-transparent border-border focus-visible:ring-primary/15 rounded-xl" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* SUBMIT BUTTON - Always visible at the bottom of the active tab */}
            <div className="pt-8 border-t border-border">
              <Button 
                type="submit" 
                className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-extrabold text-sm tracking-wider uppercase h-12 rounded-xl active:scale-[0.99] transition-all duration-150 shadow-md shadow-primary/10" 
                disabled={isSaving}
              >
                {isSaving ? <Loader2 className="mr-2 size-5 animate-spin" /> : null}
                Save {TABS.find(t => t.id === activeTab)?.label.toLowerCase()} info
              </Button>
            </div>
            
          </div>
        </form>
      </div>
    </div>
  )
}
