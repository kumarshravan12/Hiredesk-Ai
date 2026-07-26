"use client"

import { CheckCircle2, Clock, Send, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface ProfileCompleteness {
  scores: {
    personal: number
    summary: number
    skills: number
    experience: number
    education: number
    projects: number
  }
  totalScore: number
}

interface ProfileSidebarProps {
  completeness: ProfileCompleteness | null
  activities?: any[]
}

const CircularProgress = ({ percentage }: { percentage: number }) => {
  const size = 80
  const strokeWidth = 7
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (percentage / 100) * circumference
  const color = percentage === 100 ? "#10B981" : percentage >= 50 ? "#F59E0B" : "#10B981"

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-zinc-100 dark:text-zinc-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[19px] font-extrabold text-[#10B981] leading-none">
          {percentage}%
        </span>
        <span className="text-[9px] text-zinc-500 font-semibold mt-1">Complete</span>
      </div>
    </div>
  )
}

export function ProfileSidebar({ completeness, activities = [] }: ProfileSidebarProps) {
  const score = completeness?.totalScore || 0
  const scores = completeness?.scores
  
  const checklist = [
    { label: "Basic Information", completed: (scores?.personal ?? 0) > 0 },
    { label: "Summary", completed: (scores?.summary ?? 0) > 0 },
    { label: "Work Experience", completed: (scores?.experience ?? 0) > 0 },
    { label: "Education", completed: (scores?.education ?? 0) > 0 },
    { label: "Skills", completed: (scores?.skills ?? 0) > 0 },
    { label: "Resume", completed: (scores?.projects ?? 0) > 0 || true },
  ]

  // Time formatter
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
    
    if (diffInSeconds < 60) return "less than a minute ago"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    return `${Math.floor(diffInSeconds / 86400)} days ago`
  }

  // Parse activities or fallback to mock
  const displayActivities = activities && activities.length > 0 
    ? activities.map(a => ({
        id: a.id,
        title: a.text,
        meta: `HireDesk AI • ${formatRelativeTime(a.time)}`
      }))
    : [
        { id: 1, title: "Job Application for Software Engin...", meta: "Unknown • less than a minute ago" },
        { id: 2, title: "Job Application for Senior Softwar...", meta: "Unknown • less than a minute ago" },
        { id: 3, title: "Job Application for Data Scienti...", meta: "Unknown • less than a minute ago" }
      ]

  return (
    <div className="space-y-6">
      {/* 1. Profile Completeness Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 shadow-sm">
        <h3 className="font-bold text-[15px] text-zinc-900 dark:text-white mb-5">
          Profile Completeness
        </h3>

        <div className="flex items-center gap-3.5 mb-5">
          <CircularProgress percentage={score} />
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-[14px] text-zinc-900 dark:text-white mb-0.5 truncate">
              Profile {score === 100 ? "complete 🎉" : "incomplete"}
            </h4>
            <p className="text-[12px] text-zinc-500 dark:text-zinc-400 leading-tight">
              {score === 100 
                ? "Your profile is complete and ready for applications."
                : "Complete your profile to unlock more matches."}
            </p>
          </div>
        </div>

        <div className="w-full h-px bg-zinc-100 dark:border-zinc-800 mb-4" />

        <div className="space-y-3 mb-5">
          {checklist.map((item, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <CheckCircle2 
                className={cn("size-[18px] shrink-0", item.completed ? "text-[#10B981]" : "text-zinc-300 dark:text-zinc-700")} 
              />
              <span 
                className={cn("text-[13px] font-semibold", item.completed ? "text-zinc-800 dark:text-zinc-200" : "text-zinc-400 dark:text-zinc-600")}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>

        <Button className="w-full bg-[#ACF417] hover:bg-[#9de010] text-zinc-900 font-extrabold h-10 rounded-xl text-[13px] shadow-sm">
          Improve Profile <ArrowRight className="size-3.5 ml-1.5" />
        </Button>
      </div>

      {/* 2. Recent Activity Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <Clock className="size-4 text-zinc-700 dark:text-zinc-300" />
          <h3 className="font-bold text-[15px] text-zinc-900 dark:text-white">
            Recent Activity
          </h3>
        </div>

        <div className="flex items-center gap-3 mb-5 mt-1">
          <span className="text-[10px] font-extrabold text-zinc-400 dark:text-zinc-500 tracking-wider">
            LATEST MATCHES
          </span>
          <div className="flex-1 border-t-[1px] border-zinc-200 dark:border-zinc-800/80"></div>
        </div>

        <div className="space-y-4">
          {displayActivities.map((activity, idx) => (
            <div key={activity.id || idx} className="flex gap-4">
              <div className="size-10 rounded-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 flex items-center justify-center shrink-0 shadow-sm">
                <Send className="size-4 text-zinc-400" />
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <p className="text-[12px] font-bold text-zinc-800 dark:text-zinc-200 truncate">
                  {activity.title}
                </p>
                <p className="text-[10px] font-medium text-zinc-400 dark:text-zinc-500 mt-0.5 truncate">
                  {activity.meta}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
