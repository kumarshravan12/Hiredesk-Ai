"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { UploadCloud, FileText, Loader2, CheckCircle2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export function ResumeOnboardingModal({ 
  hasCompletedOnboarding 
}: { 
  hasCompletedOnboarding: boolean 
}) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(!hasCompletedOnboarding)
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  // Prevent closing
  const onOpenChange = (open: boolean) => {
    if (!open && !hasCompletedOnboarding && !isSuccess) {
      // Ignore close attempt
      return
    }
    setIsOpen(open)
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0]
      if (droppedFile.type === "application/pdf") {
        setFile(droppedFile)
      } else {
        toast.error("Please upload a PDF file")
      }
    }
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0]
      if (selectedFile.type === "application/pdf") {
        setFile(selectedFile)
      } else {
        toast.error("Please upload a PDF file")
      }
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setIsUploading(true)
    const formData = new FormData()
    formData.append("resume", file)

    try {
      const res = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      })

      const result = await res.json()

      if (!res.ok) {
        throw new Error(result.error || "Failed to process resume")
      }

      toast.success("Resume processed successfully!")
      setIsSuccess(true)
      
      // Delay closing to show success state
      setTimeout(() => {
        setIsOpen(false)
        router.refresh()
        router.push("/dashboard/profile")
      }, 2000)

    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred during upload")
      setIsUploading(false)
    }
  }

  if (hasCompletedOnboarding && !isOpen) return null

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md pointer-events-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">Welcome to Hiredesk AI! 👋</DialogTitle>
          <DialogDescription className="text-center">
            Before you can use the dashboard, please upload your resume. Our AI will automatically extract your information and build your profile.
          </DialogDescription>
        </DialogHeader>

        {!isSuccess ? (
          <div className="flex flex-col items-center gap-6 py-6">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-8 transition-colors bg-muted/30 cursor-pointer hover:bg-muted/50",
                isDragging ? "border-primary bg-primary/10" : "border-border",
                isUploading && "pointer-events-none opacity-50"
              )}
              onClick={() => document.getElementById('resume-upload')?.click()}
            >
              <input
                id="resume-upload"
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={handleFileChange}
                disabled={isUploading}
              />
              
              {!file ? (
                <>
                  <UploadCloud className="size-10 text-muted-foreground mb-4" />
                  <p className="text-sm font-medium">Click to upload or drag and drop</p>
                  <p className="text-xs text-muted-foreground mt-1">PDF files only (max 5MB)</p>
                </>
              ) : (
                <>
                  <FileText className="size-10 text-primary mb-4" />
                  <p className="text-sm font-medium text-center truncate w-full px-4">{file.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </>
              )}
            </div>

            <Button 
              className="w-full h-11 text-base font-semibold" 
              disabled={!file || isUploading}
              onClick={handleUpload}
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 size-5 animate-spin" />
                  Extracting with AI...
                </>
              ) : (
                "Upload & Parse Resume"
              )}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <div className="size-16 rounded-full bg-primary/20 flex items-center justify-center">
              <CheckCircle2 className="size-10 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-center">Resume Extracted!</h3>
            <p className="text-sm text-muted-foreground text-center">
              Redirecting you to your new profile...
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
