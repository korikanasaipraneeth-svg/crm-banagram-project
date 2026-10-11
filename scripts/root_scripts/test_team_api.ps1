$loginBody = @{
  email = 'team.lead@acme.com'
  password = 'Password123!'
} | ConvertTo-Json

Write-Host "Logging in as team.lead@acme.com..."
$loginRes = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
$token = $loginRes.token
Write-Host "Login success! User: $($loginRes.user.name), Role: $($loginRes.user.role)"

$headers = @{
  Authorization = "Bearer $token"
}

Write-Host "`nFetching /api/v1/team/overview..."
$overview = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/team/overview" -Headers $headers
Write-Host "Team Name: $($overview.data.teamName)"
Write-Host "Daily Calls: $($overview.data.kpis.dailyCalls.current) / $($overview.data.kpis.dailyCalls.target) ($($overview.data.kpis.dailyCalls.percentage)%)"
Write-Host "Meetings Today: $($overview.data.kpis.meetingsToday.total) ($($overview.data.kpis.meetingsToday.completed) completed)"
Write-Host "Pending Follow-ups: $($overview.data.kpis.pendingFollowups.total) ($($overview.data.kpis.pendingFollowups.overdue) overdue)"
Write-Host "Squad Performance Index: $($overview.data.kpis.squadPerformanceIndex.score)"
Write-Host "Supervised Members: $($overview.data.members.Count)"
foreach ($m in $overview.data.members) {
  Write-Host " - $($m.name) ($($m.role)): $($m.callsToday) calls, $($m.meetings) meetings, $($m.tasksPending) pending tasks, $($m.performancePct)% goal"
}
