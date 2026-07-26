import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { GoogleGenerativeAI } from "@google/generative-ai"
import { PDFParse } from "pdf-parse"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "")

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get("resume") as File
    
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // 1. Upload to Supabase Storage
    const fileExt = file.name.split('.').pop()
    const fileName = `${user.id}/${Math.random().toString(36).substring(7)}.${fileExt}`
    
    const { error: uploadError } = await supabase.storage
      .from("resumes")
      .upload(fileName, file)

    if (uploadError) {
      console.error("Upload error:", uploadError)
      return NextResponse.json({ error: "Failed to upload resume to storage" }, { status: 500 })
    }

    const filePath = fileName

    // 2. Parse PDF to Text
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const parser = new PDFParse({ data: buffer })
    const pdfData = await parser.getText()
    const rawText = pdfData.text

    // 3. Extract details using Gemini API
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "Gemini API key is not configured" }, { status: 500 })
    }

    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" })
    
    const prompt = `
      You are an expert resume parser. I will provide you with the raw text extracted from a resume PDF.
      Your job is to extract the following information and return it strictly as a JSON object matching this schema, with no markdown formatting or backticks around it:
      {
        "professional_summary": "Summary of the candidate (string, max 500 chars)",
        "work_experience": [
          {
            "company_name": "string",
            "job_title": "string",
            "start_date": "string (e.g. Jan 2020)",
            "end_date": "string (e.g. Present or Dec 2022)",
            "duration": "string (e.g. 2 years, 11 months)",
            "responsibilities": ["bullet 1", "bullet 2"]
          }
        ],
        "education": [
          {
            "institution": "string",
            "degree": "string",
            "start_date": "string",
            "end_date": "string"
          }
        ],
        "skills": ["skill 1", "skill 2", "skill 3"],
        "projects": [
          {
            "project_name": "string",
            "description": "string",
            "link": "string (if any)"
          }
        ]
      }

      Resume Text:
      ${rawText}
    `

    const result = await model.generateContent(prompt)
    const responseText = result.response.text()
    
    // Clean up response if Gemini wraps it in markdown blocks
    const cleanedJsonText = responseText.replace(/```json/g, "").replace(/```/g, "").trim()
    const parsedData = JSON.parse(cleanedJsonText)

    // 4. Save to Database
    // Insert resume record
    const { data: resumeRecord, error: resumeError } = await supabase
      .from("resumes")
      .insert({
        user_id: user.id,
        file_path: filePath,
        file_name: file.name,
        professional_summary: parsedData.professional_summary
      })
      .select()
      .single()

    if (resumeError || !resumeRecord) {
      console.error("Supabase insert error:", resumeError)
      throw new Error("Failed to insert resume record: " + (resumeError?.message || "Unknown error"))
    }

    const resumeId = resumeRecord.id

    // Insert work experience
    if (parsedData.work_experience?.length > 0) {
      const expData = parsedData.work_experience.map((exp: Record<string, unknown>) => ({
        user_id: user.id,
        resume_id: resumeId,
        ...exp
      }))
      await supabase.from("work_experience").insert(expData)
    }

    // Insert education
    if (parsedData.education?.length > 0) {
      const eduData = parsedData.education.map((edu: Record<string, unknown>) => ({
        user_id: user.id,
        resume_id: resumeId,
        ...edu
      }))
      await supabase.from("education").insert(eduData)
    }

    // Insert skills
    if (parsedData.skills?.length > 0) {
      const skillsData = parsedData.skills.map((skill: string) => ({
        user_id: user.id,
        resume_id: resumeId,
        skill_name: skill
      }))
      await supabase.from("skills").insert(skillsData)
    }

    // Insert projects
    if (parsedData.projects?.length > 0) {
      const projData = parsedData.projects.map((proj: Record<string, unknown>) => ({
        user_id: user.id,
        resume_id: resumeId,
        ...proj
      }))
      await supabase.from("projects").insert(projData)
    }

    // Mark onboarding as completed in profiles
    await supabase
      .from("profiles")
      .update({ onboarding_completed: true })
      .eq("id", user.id)

    return NextResponse.json({ success: true, data: parsedData })

  } catch (error: unknown) {
    console.error("Resume parsing error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process resume" },
      { status: 500 }
    )
  }
}
