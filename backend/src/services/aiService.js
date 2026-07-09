const https = require('https');
const User = require('../models/User');
const Project = require('../models/Project');

/**
 * Execute a stable HTTPS POST request using Node's native socket client.
 */
const httpsPost = (url, headers, body) => {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = https.request(options, (res) => {
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            json: async () => parsed,
          });
        } catch (err) {
          resolve({
            ok: false,
            json: async () => ({ error: 'Invalid JSON response from server.', raw: rawData }),
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(JSON.stringify(body));
    req.end();
  });
};

/**
 * Compile weekly report documents into formatted text context.
 */
const compileContext = (reports) => {
  if (!reports || reports.length === 0) {
    return 'No report records found for this period.';
  }

  return reports.map((r, index) => {
    const user = r.user?.name || 'Unknown User';
    const project = r.project?.name || 'Unknown Project';
    const startDate = r.weekStartDate ? new Date(r.weekStartDate).toISOString().split('T')[0] : 'N/A';
    const endDate = r.weekEndDate ? new Date(r.weekEndDate).toISOString().split('T')[0] : 'N/A';
    
    return `Report #${index + 1}:
- Team Member: ${user}
- Project: ${project}
- Week Range: ${startDate} to ${endDate}
- Tasks Completed: ${r.tasksCompleted?.join('; ') || 'None'}
- Planned Tasks: ${r.tasksPlanned?.join('; ') || 'None'}
- Blockers: ${r.blockers?.map((b) => typeof b === 'string' ? b : b.description).join('; ') || 'None'}
- Hours Worked: ${r.hoursWorked ?? 0} hrs
- Notes: ${r.notes || 'None'}
- Reference Links: ${r.links?.join(', ') || 'None'}`;
  }).join('\n\n');
};

/**
 * Execute chat logic. Combines system guidelines with context summary.
 */
exports.generateChatResponse = async (userMessage, reports) => {
  const contextText = compileContext(reports);

  let systemInstructions = `You are an expert Project Management AI Assistant.
You are analyzing a set of weekly status reports submitted by the engineering team.

Here is the weekly report data:
"""
${contextText}
"""

Your goal:
Understand the team activity context, highlight deliverables completed, surface blocker concerns, and call out potential workload imbalances (such as members working excessive hours or idle due to dependencies). Answer the user's question.

Constraints:
1. Ground your answers strictly in the reports data provided. Do not make up facts.
2. If the user asks a question that cannot be answered from the reports context, politely state that it's not documented in the team reports.
3. Output responses using clean Markdown spacing (headers, bullet points, bold markers) for presentation.`;

  // Dynamic system prompt overrides for shortcut buttons
  const cleanMsg = userMessage.trim().toLowerCase();
  if (cleanMsg.includes('draft executive summary email')) {
    systemInstructions = `You are an elite Chief of Staff.
Here is the weekly report data:
"""
${contextText}
"""

Your Goal:
Synthesize these engineering team logs into a crisp, non-technical bulleted email update appropriate for non-technical stakeholders. Highlight major wins, call out active project delivery risks, and omit internal technical jargon. Output the response in clean Markdown formatting (using bolding, list spacing, and headers).`;
  } else if (cleanMsg.includes('detect resource imbalances')) {
    systemInstructions = `You are an expert PM analyst.
Here is the weekly report data:
"""
${contextText}
"""

Your Goal:
Analyze these reports to detect workload imbalances. Specifically, identify:
1. Team members logging exceptionally high hours (potential burnout).
2. Projects with unequal work distribution.
3. Unresolved blockers that might stall deliverables.
Synthesize your findings into a clear, actionable audit with clear recommendations in Markdown.`;
  }

  // Option 0: OpenRouter completion
  if (process.env.OPENROUTER_API_KEY) {
    const models = [
      process.env.OPENROUTER_MODEL,
      'openrouter/free',
      'meta-llama/llama-3.2-3b-instruct:free',
      'meta-llama/llama-3-8b-instruct:free',
      'qwen/qwen-2.5-7b-instruct:free',
    ].filter(Boolean);

    for (const model of models) {
      try {
        console.log(`Sending chat query to OpenRouter via HTTPS socket using model ${model}...`);
        const response = await httpsPost(
          'https://openrouter.ai/api/v1/chat/completions',
          {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'HTTP-Referer': 'http://localhost:3000',
            'X-Title': 'Weekly Report Hub',
          },
          {
            model: model,
            messages: [
              { role: 'system', content: systemInstructions },
              { role: 'user', content: userMessage }
            ],
          }
        );

        const data = await response.json();
        if (response.ok && data.choices && data.choices[0]) {
          return data.choices[0].message.content;
        }
        console.warn(`OpenRouter model ${model} rate-limited or failed:`, data.error?.message || 'Unknown error');
      } catch (err) {
        console.error(`OpenRouter model ${model} request error:`, err.message);
      }
    }
  }

  // Option 0.5: Hugging Face Serverless Inference completion
  if (process.env.HUGGINGFACE_API_KEY || process.env.HF_TOKEN) {
    try {
      console.log('Sending chat query to Hugging Face Chat Router via HTTPS socket...');
      const rawModel = process.env.HUGGINGFACE_MODEL || 'meta-llama/Llama-3.2-3B-Instruct';
      const model = rawModel.includes(':') 
        ? rawModel 
        : (rawModel === 'katanemo/Arch-Router-1.5B' ? `${rawModel}:hf-inference` : rawModel);
      const token = process.env.HUGGINGFACE_API_KEY || process.env.HF_TOKEN;
      
      const response = await httpsPost(
        'https://router.huggingface.co/v1/chat/completions',
        { 'Authorization': `Bearer ${token}` },
        {
          model: model,
          messages: [
            { role: 'system', content: systemInstructions },
            { role: 'user', content: userMessage }
          ],
          max_tokens: 1000,
        }
      );

      const data = await response.json();
      if (response.ok && data.choices && data.choices[0]) {
        return data.choices[0].message.content;
      }
      console.error('Hugging Face response error details:', data);
    } catch (err) {
      console.error('Hugging Face request error:', err.message);
    }
  }

  // Option 3: Automated Rule-Based Context Synthesizer Fallback
  console.log('Hugging Face connection failed or not configured. Using rule-based synthesizer fallback.');
  
  const msg = userMessage.toLowerCase();
  let reply = '';

  const totalHours = reports.reduce((sum, r) => sum + (r.hoursWorked || 0), 0);
  const totalTasks = reports.reduce((sum, r) => sum + (r.tasksCompleted?.length || 0), 0);
  const blockersList = [];
  
  reports.forEach((r) => {
    r.blockers?.forEach((b) => {
      const desc = typeof b === 'string' ? b : b?.description;
      if (desc && desc.trim() !== '') {
        blockersList.push({
          user: r.user?.name || 'Unknown Member',
          text: desc,
          project: r.project?.name || 'General',
        });
      }
    });
  });

  if (msg.includes('draft executive summary email')) {
    reply = `### 📊 Executive Summary: Weekly Update\n\n`;
    reply += `**To**: Stakeholders / Leadership\n`;
    reply += `**Subject**: Weekly Engineering Update & Delivery Risk Audit\n\n`;
    reply += `Hello Team,\n\n`;
    reply += `Here is a high-level summary of engineering achievements, progress, and concerns for the current week:\n\n`;
    reply += `#### 🏆 Major Wins:\n`;
    if (totalTasks > 0) {
      const projectGrouping = {};
      reports.forEach((r) => {
        const pName = r.project?.name || 'General';
        if (!projectGrouping[pName]) projectGrouping[pName] = [];
        r.tasksCompleted?.forEach(t => projectGrouping[pName].push(t));
      });
      Object.keys(projectGrouping).forEach(pName => {
        reply += `- **${pName}**: Completed ${projectGrouping[pName].slice(0, 2).join(', ')}${projectGrouping[pName].length > 2 ? ' and other key tasks' : ''}.\n`;
      });
    } else {
      reply += `- No major task completions reported yet this week.\n`;
    }
    
    reply += `\n#### ⚠️ Project Delivery Risks:\n`;
    if (blockersList.length > 0) {
      blockersList.forEach(b => {
        reply += `- **${b.project}**: Delivery stalled due to dependency blocker ("${b.text}")\n`;
      });
    } else {
      reply += `- All active tracks are proceeding smoothly with zero delivery blockages.\n`;
    }
    
    reply += `\n#### ⏱️ Logged Resource Effort:\n`;
    reply += `- Total logged team hours: **${totalHours} hours** across **${reports.length} report submissions**.\n\n`;
    reply += `Best regards,\n\n`;
    reply += `*(Chief of Staff Assistant / Offline Synthesizer)*`;
    return reply;
  }

  if (msg.includes('detect resource imbalances')) {
    reply = `### 🔍 Resource Allocation & Imbalance Analysis\n\n`;
    reply += `An audit of **${reports.length} engineering reports** has highlighted the following resource allocations:\n\n`;
    
    const overloaded = reports.filter((r) => r.hoursWorked > 50);
    const underloaded = reports.filter((r) => r.hoursWorked < 20);
    
    reply += `#### 🚨 High Burnout Risks:\n`;
    if (overloaded.length > 0) {
      overloaded.forEach(r => {
        reply += `- **${r.user?.name || 'User'}** logged **${r.hoursWorked} hrs** on *${r.project?.name || 'Project'}*. *Action: Distribute deliverables to prevent fatigue.*\n`;
      });
    } else {
      reply += `- No team members logged over 50 hours. Burnout indicators are low.\n`;
    }

    reply += `\n#### 📉 Underutilization / Dependency Blocks:\n`;
    if (underloaded.length > 0) {
      underloaded.forEach(r => {
        reply += `- **${r.user?.name || 'User'}** logged **${r.hoursWorked} hrs** on *${r.project?.name || 'Project'}*. *Action: Check if dependencies or delays are halting work.*\n`;
      });
    } else {
      reply += `- All active team members are fully engaged with standard logged capacity.\n`;
    }

    reply += `\n#### ⚠️ Operational Bottlenecks:\n`;
    if (blockersList.length > 0) {
      reply += `There are **${blockersList.length} unresolved blockers**:\n`;
      blockersList.forEach(b => {
        reply += `- **${b.user}** is blocked on *${b.project}*: "${b.text}"\n`;
      });
    } else {
      reply += `- Zero blocking dependencies reported. Operations running at peak efficiency.\n`;
    }
    
    reply += `\n*(PM Analyst Assistant / Offline Synthesizer)*`;
    return reply;
  }

  // Check if they are asking about a specific user name
  let targetUserReport = null;
  let targetUserName = '';
  for (const r of reports) {
    const name = r.user?.name || '';
    if (name && msg.includes(name.toLowerCase())) {
      targetUserReport = r;
      targetUserName = name;
      break;
    }
  }

  // Check if they are asking about a specific project name
  let targetProjectReports = [];
  let targetProjectName = '';
  for (const r of reports) {
    const projName = r.project?.name || '';
    if (projName && msg.includes(projName.toLowerCase())) {
      targetProjectReports.push(r);
      targetProjectName = projName;
    }
  }

  if (targetUserName && targetUserReport) {
    // Specific team member report summary
    reply = `### 👤 Profile Summary: ${targetUserName}\n\n`;
    reply += `I found a status report for **${targetUserName}** matching this cycle:\n\n`;
    reply += `- **Active Project**: *${targetUserReport.project?.name || 'General'}*\n`;
    reply += `- **Time Logged**: **${targetUserReport.hoursWorked ?? 0} hours**\n`;
    
    reply += `- **Completed Tasks**:\n`;
    if (targetUserReport.tasksCompleted?.length > 0) {
      targetUserReport.tasksCompleted.forEach(t => reply += `  - ${t}\n`);
    } else {
      reply += `  - No tasks completed reported.\n`;
    }

    reply += `- **Next Week's Plan**:\n`;
    if (targetUserReport.tasksPlanned?.length > 0) {
      targetUserReport.tasksPlanned.forEach(t => reply += `  - ${t}\n`);
    } else {
      reply += `  - No plans reported.\n`;
    }

    reply += `- **Active Blockers**:\n`;
    const userBlockers = targetUserReport.blockers?.filter(b => b && b.trim() !== '') || [];
    if (userBlockers.length > 0) {
      userBlockers.forEach(b => reply += `  - ⚠️ *"${b}"*\n`);
    } else {
      reply += `  - None reported (running smoothly).\n`;
    }

    if (targetUserReport.notes) {
      reply += `- **Notes**: ${targetUserReport.notes}\n`;
    }
  } else if (targetProjectName && targetProjectReports.length > 0) {
    // Specific project summary
    reply = `### 📁 Project Focus: ${targetProjectName}\n\n`;
    reply += `Here is the status summary for **${targetProjectName}**:\n\n`;
    
    let projHours = 0;
    let projBlockers = 0;
    
    targetProjectReports.forEach(r => {
      projHours += (r.hoursWorked || 0);
      const activeB = r.blockers?.filter(b => b && b.trim() !== '') || [];
      projBlockers += activeB.length;
      
      reply += `#### 👤 ${r.user?.name || 'Member'}\n`;
      reply += `- *Hours logged*: ${r.hoursWorked ?? 0} hrs\n`;
      reply += `- *Completed Tasks*:\n`;
      r.tasksCompleted?.forEach(t => reply += `  - ${t}\n`);
      if (activeB.length > 0) {
        reply += `- *Blockers*:\n`;
        activeB.forEach(b => reply += `  - ⚠️ "${b}"\n`);
      }
      reply += `\n`;
    });
    
    reply += `\n**Consolidated Stats for ${targetProjectName}**:\n`;
    reply += `- Total hours logged: **${projHours} hrs**\n`;
    reply += `- Active blockers: **${projBlockers}**\n`;
  } else if (msg.includes('blocker') || msg.includes('stuck') || msg.includes('stop')) {
    reply = `### ⚠️ Active Team Blockers Summary\n\n`;
    if (blockersList.length === 0) {
      reply += `Good news! There are no active blockers reported by the team for this period.`;
    } else {
      reply += `There are **${blockersList.length} unresolved blockers** needing manager attention:\n\n`;
      blockersList.forEach((b) => {
        reply += `- **${b.user}** on project *${b.project}*: "${b.text}"\n`;
      });
      reply += `\n*Recommendation*: Schedule brief sync-ups with blocked team members to coordinate solutions.`;
    }
  } else if (msg.includes('workload') || msg.includes('hour') || msg.includes('overload') || msg.includes('imbalance')) {
    reply = `### ⏱️ Workload & Hours Analysis\n\n`;
    reply += `Total logged team hours: **${totalHours} hours** across ${reports.length} report submissions.\n\n`;

    const overloaded = reports.filter((r) => r.hoursWorked > 50);
    const underloaded = reports.filter((r) => r.hoursWorked < 20);

    if (overloaded.length > 0) {
      reply += `#### 🚨 High Workload Warning:\n`;
      overloaded.forEach((r) => {
        reply += `- **${r.user?.name || 'User'}** logged **${r.hoursWorked} hrs** on *${r.project?.name || 'Project'}*. Watch for bottlenecks.\n`;
      });
    }

    if (underloaded.length > 0) {
      reply += `\n#### 📉 Low Activity Warning:\n`;
      underloaded.forEach((r) => {
        reply += `- **${r.user?.name || 'User'}** logged **${r.hoursWorked} hrs** on *${r.project?.name || 'Project'}*. Check if blockers are stalling tasks.\n`;
      });
    }

    if (overloaded.length === 0 && underloaded.length === 0) {
      reply += `Workload looks balanced. Team members average **${Math.round(totalHours / (reports.length || 1))} hours** per week.`;
    }
  } else if (msg.includes('done') || msg.includes('completed') || msg.includes('achieve') || msg.includes('deliverable')) {
    reply = `### 🏆 Team Achievements & Completed Deliverables\n\n`;
    reply += `The team completed a total of **${totalTasks} achievements** during this timeframe:\n\n`;

    const projectGrouping = {};
    reports.forEach((r) => {
      const pName = r.project?.name || 'Unassigned';
      if (!projectGrouping[pName]) projectGrouping[pName] = [];
      r.tasksCompleted?.forEach((t) => {
        projectGrouping[pName].push({ user: r.user?.name || 'Team Member', task: t });
      });
    });

    Object.keys(projectGrouping).forEach((pName) => {
      reply += `#### 📁 ${pName}\n`;
      projectGrouping[pName].forEach((item) => {
        reply += `- *${item.user}*: ${item.task}\n`;
      });
      reply += `\n`;
    });
  } else {
    // Default general summary response
    reply = `### 🤖 Team Status Synthesized Summary\n\n`;
    reply += `Hello! I have analyzed **${reports.length} reports** for the selected week. Here is an overview of findings:\n\n`;
    reply += `- **Deliverables Completed**: **${totalTasks} tasks** resolved.\n`;
    reply += `- **Time Invested**: A total of **${totalHours} hours** logged.\n`;
    reply += `- **Blockers Status**: **${blockersList.length} blockers** currently unresolved.\n\n`;
    reply += `Ask me queries such as:\n`;
    reply += `- *"List active blockers"* to show block status.\n`;
    reply += `- *"Analyze workload"* to see logged hours allocation.\n`;
    reply += `- *"Summarize completed deliverables"* to review project deliverables.\n`;
    reply += `- *"Is [Name] blocked?"* to see user details.\n`;
    reply += `- *"Status of [Project Name]"* to check a specific project.\n\n`;
    reply += `*(Powered by Local PM Analyser)*`;
  }

  return reply;
};
