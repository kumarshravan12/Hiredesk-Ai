"use client"

import { useState, useRef } from "react"
import { FileText, Download, Trash2, CloudUpload, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

type Resume = {
  id: string
  file_name: string
  file_path: string
  file_size?: number | null
  created_at: string
}

export default function ResumeClient({ initialResumes }: { initialResumes: Resume[] }) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const supabase = createClient()

  // Format bytes to KB/MB
  const formatBytes = (bytes?: number | null) => {
    if (!bytes) return "Unknown size"
    if (bytes < 1024) return bytes + " Bytes"
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB"
    else return (bytes / 1048576).toFixed(1) + " MB"
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = e.dataTransfer.files
    if (files.length) {
      await handleUpload(files[0])
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await handleUpload(files[0])
    }
  }

  const handleUpload = async (file: File) => {
    if (!file.name.endsWith('.pdf') && !file.name.endsWith('.docx')) {
      toast.error("Please upload a PDF or DOCX file.")
      return
    }
    
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be under 5MB.")
      return
    }

    setIsUploading(true)
    const formData = new FormData()
    formData.append("resume", file)

    try {
      const response = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to upload and parse resume")
      }

      toast.success("Resume uploaded successfully! Your profile has been updated.")
      router.refresh() // Refresh the page to get the latest resumes from the server
    } catch (err: unknown) {
      console.error(err)
      toast.error("An error occurred during upload.")
    } finally {
      setIsUploading(false)
    }
  }

  const handleDownload = async (resume: Resume) => {
    try {
      const { data, error } = await supabase.storage.from("resumes").createSignedUrl(resume.file_path, 60)
      if (error || !data?.signedUrl) {
        throw new Error("Could not generate download link")
      }
      window.open(data.signedUrl, "_blank")
    } catch (err: unknown) {
      console.error(err)
      toast.error("Failed to download resume")
    }
  }

  const handleDelete = async (resume: Resume) => {
    try {
      // 1. Delete from storage
      await supabase.storage.from("resumes").remove([resume.file_path])
      // 2. Delete from DB
      await supabase.from("resumes").delete().eq("id", resume.id)
      
      toast.success("Resume deleted")
      router.refresh()
    } catch (err: unknown) {
      console.error(err)
      toast.error("Failed to delete resume")
    }
  }

  return (
    <div className="flex-1 p-6 lg:p-10 space-y-8 max-w-5xl">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Resume</h1>
        <p className="text-muted-foreground">
          Manage your uploaded resumes.
        </p>
      </div>

      {/* Upload Section */}
      <div className="rounded-2xl border border-border bg-linear-to-b from-card to-card/50 shadow-xl backdrop-blur-xs">
        <div className="p-6">
          <h2 className="text-xl font-bold tracking-tight mb-1">Upload another resume</h2>
          <p className="text-sm text-muted-foreground mb-6">Upload a new version to update your profile data.</p>
          
          <div 
            className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center transition-all duration-300 ${
              isDragging 
                ? 'border-primary bg-primary/5 shadow-[0_0_15px_rgba(var(--color-primary),0.05)]' 
                : 'border-border hover:border-border/80 hover:bg-muted/30'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="p-3 bg-muted rounded-2xl border border-border mb-4 shadow-inner">
              <CloudUpload className="size-8 text-primary" />
            </div>
            <p className="font-bold tracking-tight text-sm">Drop your resume here</p>
            <p className="text-xs text-muted-foreground mt-1 mb-5">PDF or DOCX, up to 5 MB</p>
            
            <input 
              type="file" 
              className="hidden" 
              ref={fileInputRef} 
              accept=".pdf,.docx" 
              onChange={handleFileSelect}
            />
            <Button 
              variant="outline" 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="rounded-xl px-6 border-border hover:bg-muted hover:text-foreground active:scale-[0.98] transition-all duration-150"
            >
              {isUploading ? <Loader2 className="mr-2 size-4 animate-spin text-primary" /> : null}
              {isUploading ? "Uploading & parsing..." : "Choose file"}
            </Button>
          </div>
        </div>
      </div>

      {/* Resumes List Section */}
      <div className="rounded-2xl border border-border bg-linear-to-b from-card to-card/50 shadow-xl backdrop-blur-xs overflow-hidden">
        <div className="p-6 pb-4 border-b border-border">
          <h2 className="text-xl font-bold tracking-tight">Your resumes</h2>
        </div>
        
        {(!initialResumes || initialResumes.length === 0) ? (
          <div className="p-12 text-center">
            <p className="text-muted-foreground text-sm">No resumes uploaded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground border-b border-border uppercase tracking-widest font-bold bg-muted/30">
                <tr>
                  <th className="px-6 py-4.5 font-bold">File</th>
                  <th className="px-6 py-4.5 font-bold">Uploaded</th>
                  <th className="px-6 py-4.5 font-bold">Size</th>
                  <th className="px-6 py-4.5 font-bold">Status</th>
                  <th className="px-6 py-4.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {initialResumes.map((resume, idx) => (
                  <tr key={resume.id} className="hover:bg-muted/40 transition-all duration-150 group">
                    <td className="px-6 py-4 font-bold flex items-center gap-2.5">
                      <div className="p-1.5 bg-muted rounded-lg border border-border">
                        <FileText className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <span className="truncate max-w-[200px] md:max-w-xs text-foreground">{resume.file_name}</span>
                      {idx === 0 && (
                        <span className="text-[9px] uppercase tracking-wider font-extrabold bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full ml-1 shadow-xs">Primary</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground font-medium whitespace-nowrap">
                      {format(new Date(resume.created_at), "MMM d, yyyy")}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground font-medium whitespace-nowrap">
                      {formatBytes(resume.file_size)}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-xs">
                        Parsed
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button variant="ghost" size="icon" className="size-9 rounded-lg hover:bg-muted hover:text-primary transition-all duration-150" onClick={() => handleDownload(resume)}>
                          <Download className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-9 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-150" onClick={() => handleDelete(resume)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
