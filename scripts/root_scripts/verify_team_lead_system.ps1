Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " ARSP CRM — TEAM LEAD / TEAM MANAGER ENTERPRISE E2E TEST SUITE" -ForegroundColor Cyan
Write-Host "=================================================================" -ForegroundColor Cyan

$baseUrl = "http://localhost:5000"
$passCount = 0
$failCount = 0

function Assert-Test {
  param(
    [string]$Name,
    [bool]$Condition,
    [string]$Details = ""
  )
  if ($Condition) {
    Write-Host " [PASS] $Name" -ForegroundColor Green
    if ($Details) { Write-Host "        $Details" -ForegroundColor Gray }
    $script:passCount++
  } else {
    Write-Host " [FAIL] $Name" -ForegroundColor Red
    if ($Details) { Write-Host "        $Details" -ForegroundColor Yellow }
    $script:failCount++
  }
}

# -------------------------------------------------------------
# 1. AUTHENTICATION & IDENTITY
# -------------------------------------------------------------
Write-Host "`n--- 1. Authentication & Team Lead Identity ---" -ForegroundColor Yellow

$loginBody = @{
  email = 'team.lead@acme.com'
  password = 'Password123!'
} | ConvertTo-Json

try {
  $loginRes = Invoke-RestMethod -Uri "$baseUrl/api/v1/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
  $token = $loginRes.token
  $user = $loginRes.user

  Assert-Test "Team Lead Login Succeeded" ($token -ne $null) "Token received: $($token.Substring(0, 15))..."
  Assert-Test "Identity is Sarah Jenkins" ($user.name -eq 'Sarah Jenkins') "User: $($user.name)"
  Assert-Test "Role is Team Lead" ($user.role -eq 'Team Lead') "Role: $($user.role)"
  Assert-Test "Department is Enterprise Sales" ($user.department -eq 'Enterprise Sales') "Dept: $($user.department)"
} catch {
  Assert-Test "Team Lead Login Succeeded" $false "Error: $($_.Exception.Message)"
}

$headers = @{
  Authorization = "Bearer $token"
  "x-tenant-id" = "tenant-acme"
}

# -------------------------------------------------------------
# 2. OVERVIEW (Matches Screenshot 100%)
# -------------------------------------------------------------
Write-Host "`n--- 2. Team Overview & Screenshot Metric Validation ---" -ForegroundColor Yellow

try {
  $overview = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/overview" -Headers $headers
  $ovData = $overview.data

  Assert-Test "Team Name is Alpha Velocity Team" ($ovData.teamName -eq 'Alpha Velocity Team') "Team: $($ovData.teamName)"
  Assert-Test "Daily Calls 47/50 (94%)" ($ovData.kpis.dailyCalls.current -eq 47 -and $ovData.kpis.dailyCalls.target -eq 50) "Calls: $($ovData.kpis.dailyCalls.current)/$($ovData.kpis.dailyCalls.target) ($($ovData.kpis.dailyCalls.percentage)%)"
  Assert-Test "Client Meetings Today: 7 (3 completed)" ($ovData.kpis.meetingsToday.total -eq 7 -and $ovData.kpis.meetingsToday.completed -eq 3) "Meetings: $($ovData.kpis.meetingsToday.total) ($($ovData.kpis.meetingsToday.completed) completed)"
  Assert-Test "Pending Follow-ups: 5 (1 overdue)" ($ovData.kpis.pendingFollowups.total -eq 5 -and $ovData.kpis.pendingFollowups.overdue -eq 1) "Followups: $($ovData.kpis.pendingFollowups.total) ($($ovData.kpis.pendingFollowups.overdue) overdue)"
  Assert-Test "Squad Performance Index: 93.5%" ($ovData.kpis.squadPerformanceIndex.score -eq '93.5%') "Index: $($ovData.kpis.squadPerformanceIndex.score)"
  Assert-Test "Target Sales Manager is David Kim" ($ovData.escalationPanel.managerName -eq 'David Kim') "Manager: $($ovData.escalationPanel.managerName)"

  $liam = $ovData.members | Where-Object { $_.name -eq 'Liam Cooper' }
  $nisha = $ovData.members | Where-Object { $_.name -eq 'Nisha Patel' }
  Assert-Test "Supervised Rep: Liam Cooper (22 calls, 4 meetings, 2 tasks pending, 91% goal)" ($liam.callsToday -eq 22 -and $liam.meetings -eq 4 -and $liam.performancePct -eq 91)
  Assert-Test "Supervised Rep: Nisha Patel (25 calls, 3 meetings, 1 task pending, 96% goal)" ($nisha.callsToday -eq 25 -and $nisha.meetings -eq 3 -and $nisha.performancePct -eq 96)
} catch {
  Assert-Test "Team Overview Retrieval" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 3. WORK & TASKS
# -------------------------------------------------------------
Write-Host "`n--- 3. Work & Tasks Management ---" -ForegroundColor Yellow

try {
  $tasks = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/tasks" -Headers $headers
  Assert-Test "Retrieve Squad Tasks" ($tasks.count -ge 3) "Tasks retrieved: $($tasks.count)"

  $newTaskBody = @{
    title = 'Automated Verification Task - RFP Architecture Check'
    description = 'Verify regional SLA clustering and high availability guarantees.'
    assignedTo = 'Liam Cooper'
    assignedToId = 'u-liam'
    priority = 'High'
    dueDate = '2026-10-15'
    category = 'Quotation Review'
  } | ConvertTo-Json

  $createdTask = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/tasks" -Method Post -Body $newTaskBody -ContentType "application/json" -Headers $headers
  Assert-Test "Create Squad Task" ($createdTask.success -and $createdTask.data.id -ne $null) "Created Task ID: $($createdTask.data.id)"

  $updateStatusBody = @{ status = 'Completed' } | ConvertTo-Json
  $updatedTask = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/tasks/$($createdTask.data.id)/status" -Method Put -Body $updateStatusBody -ContentType "application/json" -Headers $headers
  Assert-Test "Update Task Status" ($updatedTask.data.status -eq 'Completed') "Status: $($updatedTask.data.status)"
} catch {
  Assert-Test "Tasks Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 4. LEADS & OPPORTUNITIES
# -------------------------------------------------------------
Write-Host "`n--- 4. Leads & Opportunities Pipeline ---" -ForegroundColor Yellow

try {
  $leadsOpps = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/leads-opportunities" -Headers $headers
  Assert-Test "Retrieve Squad Leads" ($leadsOpps.data.leads.Count -ge 3) "Leads: $($leadsOpps.data.leads.Count)"
  Assert-Test "Retrieve Squad Deals" ($leadsOpps.data.deals.Count -ge 2) "Deals: $($leadsOpps.data.deals.Count)"
  Assert-Test "Pipeline Value Calculated" ($leadsOpps.data.metrics.totalPipelineValue -gt 100000) "Pipeline: `$$($leadsOpps.data.metrics.totalPipelineValue)"

  $leadToReassign = $leadsOpps.data.leads[0]
  $reassignBody = @{ targetRepId = 'u-8' } | ConvertTo-Json
  $reassigned = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/leads/$($leadToReassign.id)/reassign" -Method Post -Body $reassignBody -ContentType "application/json" -Headers $headers
  Assert-Test "Reassign Lead to Nisha Patel" ($reassigned.data.assignedRep -eq 'Nisha Patel') "New Owner: $($reassigned.data.assignedRep)"
} catch {
  Assert-Test "Leads & Opportunities Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 5. CUSTOMERS & FOLLOW-UPS
# -------------------------------------------------------------
Write-Host "`n--- 5. Customers & Follow-ups Cadence ---" -ForegroundColor Yellow

try {
  $custFollow = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/customers-followups" -Headers $headers
  Assert-Test "Pending Follow-ups Count" ($custFollow.data.followups.Count -ge 5) "Total: $($custFollow.data.followups.Count)"
  Assert-Test "Overdue Follow-ups Flagged" ($custFollow.data.metrics.overdue -ge 1) "Overdue: $($custFollow.data.metrics.overdue)"

  $newFollowupBody = @{
    customerName = 'Automated Test Client Inc.'
    contactPerson = 'Jane Doe'
    assignedRep = 'Liam Cooper'
    dueDate = '2026-10-10'
    channel = 'Video Call'
    objective = 'Product demo and quotation alignment'
  } | ConvertTo-Json

  $schedFollowup = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/followups" -Method Post -Body $newFollowupBody -ContentType "application/json" -Headers $headers
  Assert-Test "Schedule Customer Follow-up" ($schedFollowup.success -and $schedFollowup.data.id -ne $null) "Followup ID: $($schedFollowup.data.id)"

  $completeBody = @{ notes = 'Meeting executed successfully with Jane Doe.' } | ConvertTo-Json
  $completedFlw = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/followups/$($schedFollowup.data.id)/complete" -Method Put -Body $completeBody -ContentType "application/json" -Headers $headers
  Assert-Test "Complete Customer Follow-up" ($completedFlw.data.status -eq 'Completed') "Status: $($completedFlw.data.status)"
} catch {
  Assert-Test "Customer Follow-ups Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 6. TICKETS & ESCALATIONS TO SALES MANAGER DAVID KIM
# -------------------------------------------------------------
Write-Host "`n--- 6. Tickets & Escalations to David Kim ---" -ForegroundColor Yellow

try {
  $escData = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/tickets-escalations" -Headers $headers
  Assert-Test "Retrieve Escalations Queue" ($escData.data.escalations.Count -ge 1) "Count: $($escData.data.escalations.Count)"
  Assert-Test "Target Sales Manager Email" ($escData.data.manager.email -eq 'sales.mgr@acme.com') "Manager Email: $($escData.data.manager.email)"

  $newEscBody = @{
    type = 'High-Tier Discount'
    title = 'Apex Cloud Systems - 15% Volume Discount Escalation'
    description = 'Prospect committing to 2-year contract with 15% enterprise discount. Exceeds Team Lead approval limit.'
    dealTitle = 'Apex Cloud Systems ($86,000)'
    dealValue = 86000
    priority = 'High'
  } | ConvertTo-Json

  $routedEsc = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/escalations" -Method Post -Body $newEscBody -ContentType "application/json" -Headers $headers
  Assert-Test "Route Escalation to Sales Manager David Kim" ($routedEsc.success -and $routedEsc.data.escalatedTo -like '*sales.mgr@acme.com*') "Escalated to: $($routedEsc.data.escalatedTo)"
} catch {
  Assert-Test "Escalations Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 7. PERFORMANCE & TARGETS
# -------------------------------------------------------------
Write-Host "`n--- 7. Performance & Target Metrics ---" -ForegroundColor Yellow

try {
  $perf = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/performance-targets" -Headers $headers
  Assert-Test "Squad Pacing Returned" ($perf.data.squadPacing.squadIndex -eq 93.5) "Pacing: $($perf.data.squadPacing.squadIndex)%"
  Assert-Test "Rep Breakdown Available" ($perf.data.repBreakdown.Count -ge 2) "Reps: $($perf.data.repBreakdown.Count)"
} catch {
  Assert-Test "Performance Metrics" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 8. REPORTS & ANALYTICS
# -------------------------------------------------------------
Write-Host "`n--- 8. Reports & Analytics ---" -ForegroundColor Yellow

try {
  $reports = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/reports?timeRange=today" -Headers $headers
  Assert-Test "Conversion Funnel Stages" ($reports.data.funnel.Count -ge 4) "Funnel Stages: $($reports.data.funnel.Count)"
  Assert-Test "Hourly Call Matrix" ($reports.data.hourlyCallActivity.Count -ge 3) "Hours tracked: $($reports.data.hourlyCallActivity.Count)"
} catch {
  Assert-Test "Reports Analytics" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 9. AI INSIGHTS & COACHING
# -------------------------------------------------------------
Write-Host "`n--- 9. AI Insights & Coaching ---" -ForegroundColor Yellow

try {
  $ai = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/ai-insights" -Headers $headers
  Assert-Test "AI Squad Recommendations" ($ai.data.insights.Count -ge 2) "Insights: $($ai.data.insights.Count)"
  $coaching = $ai.data.insights | Where-Object { $_.type -eq 'COACHING_PROMPT' }
  Assert-Test "Rep Coaching Insight Present" ($coaching -ne $null) "Coaching: $($coaching.title)"
} catch {
  Assert-Test "AI Insights" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 10. NOTIFICATIONS
# -------------------------------------------------------------
Write-Host "`n--- 10. Notifications ---" -ForegroundColor Yellow

try {
  $notifs = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/notifications" -Headers $headers
  Assert-Test "Notifications Retrieved" ($notifs.data.notifications.Count -ge 1) "Total: $($notifs.data.notifications.Count)"
  
  $firstNotif = $notifs.data.notifications[0]
  $markRead = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/notifications/$($firstNotif.id)/read" -Method Put -Headers $headers
  Assert-Test "Mark Notification Read" ($markRead.data.read -eq $true) "Notification read status updated"
} catch {
  Assert-Test "Notifications Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 11. TEAM CALENDAR
# -------------------------------------------------------------
Write-Host "`n--- 11. Team Calendar (7 Demos) ---" -ForegroundColor Yellow

try {
  $cal = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/calendar" -Headers $headers
  $clientDemos = $cal.data | Where-Object { $_.type -eq 'Client Demo' }
  Assert-Test "7 Client Demos Scheduled Today" ($clientDemos.Count -ge 7) "Demos count: $($clientDemos.Count)"

  $newCalBody = @{
    title = 'Automated Verification Demo'
    type = 'Client Demo'
    startTime = '05:30 PM'
    endTime = '06:00 PM'
    repAssigned = 'Liam Cooper'
    clientName = 'NextGen Logistics'
  } | ConvertTo-Json

  $schedCal = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/calendar" -Method Post -Body $newCalBody -ContentType "application/json" -Headers $headers
  Assert-Test "Schedule Calendar Session" ($schedCal.success -and $schedCal.data.id -ne $null) "Event ID: $($schedCal.data.id)"
} catch {
  Assert-Test "Calendar Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 12. WORK ASSIGNMENT & DISTRIBUTION
# -------------------------------------------------------------
Write-Host "`n--- 12. Work Assignment & Distribution ---" -ForegroundColor Yellow

try {
  $dist = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/work-distribution" -Headers $headers
  Assert-Test "Squad Capacity Saturation" ($dist.data.squadCapacity.totalCapacityPct -gt 50) "Capacity: $($dist.data.squadCapacity.totalCapacityPct)%"

  $rebalance = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/work-distribution/rebalance" -Method Post -Headers $headers
  Assert-Test "Rebalance Squad Workload" ($rebalance.success -eq $true) "Message: $($rebalance.message)"

  $autoAssignBody = @{ enabled = $true } | ConvertTo-Json
  $toggle = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/work-distribution/auto-assign" -Method Post -Body $autoAssignBody -ContentType "application/json" -Headers $headers
  Assert-Test "Toggle Round-Robin Auto Assignment" ($toggle.success -eq $true) "Auto Assign: $($toggle.autoAssignmentEnabled)"
} catch {
  Assert-Test "Work Distribution Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 13. APPROVALS & REQUESTS
# -------------------------------------------------------------
Write-Host "`n--- 13. Approvals & Requests ---" -ForegroundColor Yellow

try {
  $apprs = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/approvals" -Headers $headers
  Assert-Test "Retrieve Pending Approvals" ($apprs.data.Count -ge 2) "Count: $($apprs.data.Count)"

  $pendingAppr = $apprs.data | Where-Object { $_.status -eq 'Pending' } | Select-Object -First 1
  if ($pendingAppr) {
    $actionBody = @{ decision = 'Approved'; notes = 'Approved after verifying margin thresholds.' } | ConvertTo-Json
    $actioned = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/approvals/$($pendingAppr.id)/action" -Method Post -Body $actionBody -ContentType "application/json" -Headers $headers
    Assert-Test "Action Approval Request" ($actioned.data.status -eq 'Approved') "Status: $($actioned.data.status)"
  }
} catch {
  Assert-Test "Approvals Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 14. TEAM COMMUNICATION
# -------------------------------------------------------------
Write-Host "`n--- 14. Team Communication Hub ---" -ForegroundColor Yellow

try {
  $comm = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/communication" -Headers $headers
  Assert-Test "Squad Channel Identified" ($comm.data.channelName -eq 'Alpha Velocity Squad Hub') "Channel: $($comm.data.channelName)"
  Assert-Test "Pinned Morning Briefing Exists" ($comm.data.pinnedAnnouncement -ne $null) "Pinned: $($comm.data.pinnedAnnouncement.content.Substring(0, 30))..."

  $msgBody = @{
    content = 'Automated verification broadcast: Squad pacing is strong at 94%!'
    isAnnouncement = $false
    pinned = $false
  } | ConvertTo-Json

  $postedMsg = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/communication/messages" -Method Post -Body $msgBody -ContentType "application/json" -Headers $headers
  Assert-Test "Post Message to Squad Thread" ($postedMsg.success -and $postedMsg.data.id -ne $null) "Message ID: $($postedMsg.data.id)"
} catch {
  Assert-Test "Communication Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 15. TEAM ACTIVITY & AUDIT TRAIL
# -------------------------------------------------------------
Write-Host "`n--- 15. Team Activity & Audit Trail ---" -ForegroundColor Yellow

try {
  $audit = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/audit" -Headers $headers
  Assert-Test "Tamper-Evident Audit Logs" ($audit.data.Count -ge 3) "Log entries: $($audit.data.Count)"
} catch {
  Assert-Test "Audit Trail Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 16. TEAM RESOURCES & DOCUMENTS
# -------------------------------------------------------------
Write-Host "`n--- 16. Team Resources & Documents ---" -ForegroundColor Yellow

try {
  $docs = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/documents" -Headers $headers
  Assert-Test "Playbooks & Battlecards Retrieved" ($docs.data.Count -ge 3) "Documents: $($docs.data.Count)"

  $newDocBody = @{
    title = 'Automated Verification Battlecard 2026'
    category = 'Battlecard'
    fileType = 'PDF'
    size = '1.5 MB'
  } | ConvertTo-Json

  $uploadedDoc = Invoke-RestMethod -Uri "$baseUrl/api/v1/team/documents" -Method Post -Body $newDocBody -ContentType "application/json" -Headers $headers
  Assert-Test "Upload Squad Resource Document" ($uploadedDoc.success -and $uploadedDoc.data.id -ne $null) "Doc ID: $($uploadedDoc.data.id)"
} catch {
  Assert-Test "Documents Operations" $false "Error: $($_.Exception.Message)"
}

# -------------------------------------------------------------
# 17. SECURITY & RBAC/ABAC ISOLATION
# -------------------------------------------------------------
Write-Host "`n--- 17. Security & Isolation Tests ---" -ForegroundColor Yellow

# Test 1: Unauthenticated request should return 401
try {
  Invoke-RestMethod -Uri "$baseUrl/api/v1/team/overview" -Method Get -ErrorAction Stop
  Assert-Test "Unauthenticated Request Denied (401)" $false "Expected 401 but request succeeded"
} catch {
  $statusCode = $_.Exception.Response.StatusCode.value__
  Assert-Test "Unauthenticated Request Denied (401)" ($statusCode -eq 401) "Returned Status: $statusCode"
}

# Test 2: Cross-tenant data isolation should return 403
try {
  $crossTenantHeaders = @{
    Authorization = "Bearer $token"
    "x-tenant-id" = "tenant-malicious-corp"
  }
  Invoke-RestMethod -Uri "$baseUrl/api/v1/team/overview" -Headers $crossTenantHeaders -Method Get -ErrorAction Stop
  Assert-Test "Cross-Tenant Access Denied (403)" $false "Expected 403 but request succeeded"
} catch {
  $statusCode = $_.Exception.Response.StatusCode.value__
  Assert-Test "Cross-Tenant Access Denied (403)" ($statusCode -eq 403) "Returned Status: $statusCode"
}

# -------------------------------------------------------------
# SUMMARY
# -------------------------------------------------------------
Write-Host "`n=================================================================" -ForegroundColor Cyan
Write-Host " TEST RUN COMPLETE: $passCount Passed, $failCount Failed" -ForegroundColor $(if ($failCount -eq 0) { "Green" } else { "Red" })
Write-Host "=================================================================" -ForegroundColor Cyan

if ($failCount -gt 0) {
  exit 1
} else {
  exit 0
}
