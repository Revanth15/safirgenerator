"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Copy, Check } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

interface User {
  id: string
  rank: string
  nric: string
  name: string
  pes: string
}

interface FormData {
  unitName: string
  type: string
  serviceman: string
  date: string
  time: string
  location: string
  description: string
  updates: string
  followUpAction: string
  followUpActionOther: string
  nokInformed: string
  hhqGsoc: string
  itiDoo: string
  whatsapp9Doo: string
  call9DivDoo: string
  gsocVerbal: string
  asisReport: string
  reportedBy: string
}

interface IRPreviewProps {
  formData: FormData
  incidentNo: number
  users: User[]
}

export function IRPreview({ formData, incidentNo, users }: IRPreviewProps) {
  const [copied, setCopied] = useState(false)

  const displayField = (value: string) => (value === "No" ? "" : value)

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ""
    const date = new Date(dateStr)
    const day = String(date.getDate()).padStart(2, "0")
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const year = String(date.getFullYear()).slice(-2)
    return `${day}${month}${year}`
  }

  const formatTime = (timeStr: string) => {
    if (!timeStr) return ""
    return timeStr.replace(":", "") + "hrs"
  }

  const selectedUser = users.find((u) => u.id === formData.serviceman)

  const generateFormattedText = () => {
    const incidentNoText = `Incident No. ${incidentNo} from ${formData.unitName} on ${formatDate(formData.date)}`

    const serviceman = selectedUser
      ? `${selectedUser.nric}, ${selectedUser.rank} ${selectedUser.name}, ${selectedUser.pes}`
      : ""

    const followUpAction = formData.followUpAction === "Other" ? formData.followUpActionOther : formData.followUpAction

    return `*${incidentNoText}*

1. Type of Incident:
${formData.type || ""}

2. Serviceman Involved:
${serviceman}

3. Date & Time of Incident:
${formatDate(formData.date)} / ${formatTime(formData.time)}

4. Location of Incident:
${formData.location || ""}

5. Brief Description of the incident:
${formData.description || ""}

6. Updates:
${formData.updates || ""}

7. Follow up Actions:
${followUpAction || ""}

8. NOK Informed: ${displayField(formData.nokInformed)}

9. HHQ/GSOC Informed: ${displayField(formData.hhqGsoc)}
a. ITI DOO: ${displayField(formData.itiDoo)}
b. Whatsapp 9 DOO: ${displayField(formData.whatsapp9Doo)}
c. Call 9 DIV DOO: ${displayField(formData.call9DivDoo)}
d. GSOC verbal: ${displayField(formData.gsocVerbal)}
e. ASIS Report: ${displayField(formData.asisReport)}

10. Reported by:
${formData.reportedBy || ""}`
  }

  const handleCopy = async () => {
    const text = generateFormattedText()
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success("Report copied to clipboard")
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
        toast.error("Failed to copy to clipboard :" + error)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Live Preview</CardTitle>
        <CardDescription>Formatted incident report ready to copy</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-muted rounded-lg p-4 border shadow-sm">
          <pre className="font-mono text-sm whitespace-pre-wrap leading-relaxed">{generateFormattedText()}</pre>
        </div>

        <Button onClick={handleCopy} className="w-full" variant={copied ? "secondary" : "default"}>
          {copied ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 mr-2" />
              Copy to Clipboard
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
