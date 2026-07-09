/**
 * ==========================================================================
 * APP.JS - CORE LOGIC AND INTERACTION
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {

  // --- STATE SYSTEM ---
  const state = {
    currentView: 'onboarding', // 'onboarding' or 'dashboard'
    activeTab: 'modules',      // sidebar active tab
    activeFilter: 'all',       // agent modules filter
    onboarding: {
      step1: { configured: false, orgName: '', buildings: '' },
      step2: { configured: false, sources: [] },
      step3: { configured: true, agents: ['energy', 'maintenance', 'occupancy', 'security'] }
    },
    agents: {
      energy: { active: true, category: 'sustainability' },
      maintenance: { active: true, category: 'maintenance' },
      occupancy: { active: true, category: 'operations' },
      security: { active: true, category: 'security' }
    },
    chatOpen: false,
    logsPaused: false
  };

  // --- DOM ELEMENTS ---
  const views = {
    onboarding: document.getElementById('onboarding-view'),
    dashboard: document.getElementById('dashboard-view')
  };

  const onboardingElements = {
    getStartedBtn: document.getElementById('get-started-btn'),
    stepCards: document.querySelectorAll('.step-card'),
    saveStepBtns: document.querySelectorAll('.btn-save-step'),
    // Step 1
    inputOrgName: document.getElementById('input-org-name'),
    selectBuildings: document.getElementById('select-buildings'),
    summaryStep1: document.getElementById('summary-step-1'),
    // Step 2
    dataCheckboxes: document.querySelectorAll('input[name="data-source"]'),
    summaryStep2: document.getElementById('summary-step-2'),
    // Step 3
    agentSetupToggles: document.querySelectorAll('.agent-setup-toggle'),
    summaryStep3: document.getElementById('summary-step-3')
  };

  const dashboardElements = {
    sidebar: document.getElementById('sidebar'),
    toggleSidebarBtn: document.getElementById('toggle-sidebar-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    menuItems: document.querySelectorAll('.menu-item'),
    liveTime: document.getElementById('live-time'),
    activeModulesCount: document.getElementById('active-modules-count'),
    filterBtns: document.querySelectorAll('.filter-bar .filter-btn'),
    agentCards: document.querySelectorAll('.agent-card'),
    agentStatusToggles: document.querySelectorAll('.agent-card .agent-status-toggle'),
    // Collaboration Flow Map SVG components
    nodes: {
      energy: document.getElementById('node-energy'),
      maintenance: document.getElementById('node-maintenance'),
      occupancy: document.getElementById('node-occupancy'),
      security: document.getElementById('node-security')
    },
    connections: {
      energyMaint: document.getElementById('line-energy-maintenance'),
      maintOccup: document.getElementById('line-maintenance-occupancy'),
      occupSec: document.getElementById('line-occupancy-security'),
      energyOccup: document.getElementById('line-energy-occupancy'),
      secMaint: document.getElementById('line-security-maintenance')
    },
    particles: {
      energyMaint: document.getElementById('p-energy-maint'),
      maintOccup: document.getElementById('p-maint-occup'),
      occupSec: document.getElementById('p-occup-sec'),
      energyOccup: document.getElementById('p-energy-occup')
    },
    viewOrchestrationBtn: document.getElementById('view-orchestration-btn'),
    // Placeholders
    placeholderPage: document.getElementById('page-placeholder'),
    placeholderTitle: document.getElementById('placeholder-title'),
    placeholderBackBtn: document.getElementById('placeholder-back-btn'),
    modulesPage: document.getElementById('page-modules')
  };

  const chatElements = {
    sidebarAskBtn: document.getElementById('sidebar-ask-ai-btn'),
    panel: document.getElementById('chat-panel'),
    closeBtn: document.getElementById('chat-close-btn'),
    messagesContainer: document.getElementById('chat-messages'),
    inputField: document.getElementById('chat-text-input'),
    sendBtn: document.getElementById('chat-send-btn'),
    quickBtns: document.querySelectorAll('.quick-prompt-btn')
  };

  const logModalElements = {
    overlay: document.getElementById('orchestration-modal'),
    closeBtn: document.getElementById('modal-close-btn'),
    logContent: document.getElementById('terminal-log-content'),
    clearBtn: document.getElementById('clear-logs-btn'),
    pauseBtn: document.getElementById('pause-logs-btn')
  };


  // ==========================================================================
  // SPA ROUTING & VIEW CONTROLLER
  // ==========================================================================

  function setView(viewName) {
    state.currentView = viewName;
    if (viewName === 'onboarding') {
      views.dashboard.classList.remove('active');
      setTimeout(() => {
        views.onboarding.classList.add('active');
      }, 150);
    } else {
      views.onboarding.classList.remove('active');
      setTimeout(() => {
        // Sync agent states set in onboarding to dashboard
        syncOnboardingToDashboard();
        views.dashboard.classList.add('active');
      }, 150);
    }
  }

  // --- Sync Onboarding settings into Dashboard UI ---
  function syncOnboardingToDashboard() {
    state.onboarding.step3.agents.forEach(agentId => {
      const toggle = document.querySelector(`.agent-status-toggle[data-target="${agentId}"]`);
      if (toggle) {
        toggle.checked = true;
        state.agents[agentId].active = true;
      }
    });
    
    // Deactivate agents not selected in onboarding
    Object.keys(state.agents).forEach(agentId => {
      if (!state.onboarding.step3.agents.includes(agentId)) {
        const toggle = document.querySelector(`.agent-status-toggle[data-target="${agentId}"]`);
        if (toggle) {
          toggle.checked = false;
          state.agents[agentId].active = false;
        }
      }
    });
    
    updateActiveModulesCount();
    updateCollaborationFlowMap();
  }

  // --- Sidebar navigation ---
  dashboardElements.menuItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      
      const tab = item.getAttribute('data-tab');
      if (tab === 'logout') return; // Handled separately
      
      // Update UI active states
      dashboardElements.menuItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      
      state.activeTab = tab;
      
      if (tab === 'modules') {
        dashboardElements.placeholderPage.classList.remove('active');
        dashboardElements.modulesPage.classList.add('active');
      } else {
        // Show placeholders for high fidelity
        dashboardElements.modulesPage.classList.remove('active');
        
        let titleText = tab.charAt(0).toUpperCase() + tab.slice(1);
        if (tab === 'orders') titleText = "Work Orders";
        if (tab === 'agents') titleText = "AI Agent Settings";
        
        dashboardElements.placeholderTitle.textContent = titleText;
        dashboardElements.placeholderPage.classList.add('active');
      }
    });
  });

  // Placeholder Back button
  dashboardElements.placeholderBackBtn.addEventListener('click', () => {
    state.activeTab = 'modules';
    dashboardElements.menuItems.forEach(i => {
      if (i.getAttribute('data-tab') === 'modules') i.classList.add('active');
      else i.classList.remove('active');
    });
    dashboardElements.placeholderPage.classList.remove('active');
    dashboardElements.modulesPage.classList.add('active');
  });

  // Logout action
  dashboardElements.logoutBtn.addEventListener('click', () => {
    setView('onboarding');
  });

  // Toggle Sidebar (Mobile Hamburger)
  dashboardElements.toggleSidebarBtn.addEventListener('click', () => {
    dashboardElements.sidebar.classList.toggle('open');
  });

  // Close sidebar on menu click (Mobile helper)
  dashboardElements.menuItems.forEach(item => {
    item.addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        dashboardElements.sidebar.classList.remove('open');
      }
    });
  });


  // ==========================================================================
  // ONBOARDING WORKFLOW LOGIC
  // ==========================================================================

  // --- Expand/Collapse Step Panels ---
  onboardingElements.stepCards.forEach(card => {
    card.addEventListener('click', (e) => {
      // Don't toggle panel if clicking inside form controls or buttons
      if (e.target.closest('.step-interactive-panel') && !e.target.classList.contains('btn-save-step')) {
        return;
      }
      
      const step = card.getAttribute('data-step');
      
      onboardingElements.stepCards.forEach(c => {
        if (c !== card) c.classList.remove('active');
      });
      
      card.classList.toggle('active');
    });
  });

  // --- Save button triggers ---
  onboardingElements.saveStepBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation(); // prevent collapsing card
      const step = btn.getAttribute('data-step');
      const card = document.getElementById(`step-card-${step}`);
      
      if (step === '1') {
        const orgName = onboardingElements.inputOrgName.value.trim();
        const buildings = onboardingElements.selectBuildings.value;
        
        if (!orgName || !buildings) {
          alert('Please fill out the organization details.');
          return;
        }
        
        state.onboarding.step1.orgName = orgName;
        state.onboarding.step1.buildings = buildings;
        state.onboarding.step1.configured = true;
        
        // Update Card summary UI
        const buildingText = onboardingElements.selectBuildings.options[onboardingElements.selectBuildings.selectedIndex].text;
        onboardingElements.summaryStep1.textContent = `${orgName} (${buildingText})`;
        card.classList.add('configured');
        card.classList.remove('active');
      } 
      else if (step === '2') {
        const selected = [];
        onboardingElements.dataCheckboxes.forEach(cb => {
          if (cb.checked) selected.push(cb.value);
        });
        
        if (selected.length === 0) {
          alert('Please select at least one integration source.');
          return;
        }
        
        state.onboarding.step2.sources = selected;
        state.onboarding.step2.configured = true;
        
        // Update UI
        onboardingElements.summaryStep2.textContent = `${selected.join(', ')} connected`;
        card.classList.add('configured');
        card.classList.remove('active');
      } 
      else if (step === '3') {
        const selectedAgents = [];
        onboardingElements.agentSetupToggles.forEach(cb => {
          if (cb.checked) selectedAgents.push(cb.value.toLowerCase());
        });
        
        state.onboarding.step3.agents = selectedAgents;
        state.onboarding.step3.configured = true;
        
        // Update UI
        onboardingElements.summaryStep3.textContent = `${selectedAgents.length} Agents active`;
        card.classList.add('configured');
        card.classList.remove('active');
      }
    });
  });

  // --- Get Started button action ---
  onboardingElements.getStartedBtn.addEventListener('click', () => {
    // If not configured, configure step 1 and 2 with mock presets to prevent blocking the user
    if (!state.onboarding.step1.configured) {
      state.onboarding.step1.orgName = "Default HQ";
      state.onboarding.step1.buildings = "2-5";
      state.onboarding.step1.configured = true;
      onboardingElements.summaryStep1.textContent = "Default HQ (2-5 Buildings)";
      document.getElementById('step-card-1').classList.add('configured');
    }
    if (!state.onboarding.step2.configured) {
      state.onboarding.step2.sources = ["BACnet", "Modbus"];
      state.onboarding.step2.configured = true;
      onboardingElements.summaryStep2.textContent = "BACnet, Modbus connected";
      document.getElementById('step-card-2').classList.add('configured');
    }
    
    // Proceed to Dashboard SPA view
    setView('dashboard');
  });


  // ==========================================================================
  // DASHBOARD TELEMETRY & AGENT CONTROL
  // ==========================================================================

  // --- Live Time Clock Display ---
  function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    let seconds = now.getSeconds();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    minutes = minutes < 10 ? '0' + minutes : minutes;
    seconds = seconds < 10 ? '0' + seconds : seconds;
    
    const timeStr = `${hours}:${minutes}:${seconds} ${ampm}`;
    dashboardElements.liveTime.textContent = timeStr;
  }
  setInterval(updateClock, 1000);
  updateClock();

  // --- Agent On/Off Toggles ---
  dashboardElements.agentStatusToggles.forEach(toggle => {
    toggle.addEventListener('change', (e) => {
      const agentId = toggle.getAttribute('data-target');
      const active = toggle.checked;
      
      // Update State
      state.agents[agentId].active = active;
      
      // Update Card Visuals
      const card = document.getElementById(`agent-${agentId}`);
      const statusLabel = card.querySelector('.agent-status-label');
      
      if (active) {
        card.classList.remove('disabled');
        statusLabel.textContent = "Active";
        statusLabel.className = "agent-status-label active";
      } else {
        card.classList.add('disabled');
        statusLabel.textContent = "Inactive";
        statusLabel.className = "agent-status-label inactive";
      }
      
      // Trigger side updates
      updateActiveModulesCount();
      updateCollaborationFlowMap();
    });
  });

  // --- Active Count calculation ---
  function updateActiveModulesCount() {
    const activeCount = Object.values(state.agents).filter(a => a.active).length;
    dashboardElements.activeModulesCount.textContent = activeCount;
    
    // Toggle active green status badge dynamically
    const badge = document.querySelector('.active-badge-status-dot');
    if (activeCount > 0) {
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
    }
  }

  // --- Filter Tabs logic ---
  dashboardElements.filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      dashboardElements.filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const filter = btn.getAttribute('data-filter');
      state.activeFilter = filter;
      
      dashboardElements.agentCards.forEach(card => {
        const agentName = card.getAttribute('data-agent');
        const agentCategory = state.agents[agentName].category;
        
        if (filter === 'all' || agentCategory === filter) {
          card.style.display = 'grid';
          // trigger fade-in animation
          card.style.opacity = '0';
          setTimeout(() => {
            card.style.opacity = state.agents[agentName].active ? '1' : '0.65';
          }, 50);
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // --- SVG Collaboration Flow Map Dynamic Updates ---
  function updateCollaborationFlowMap() {
    const s = state.agents;
    
    // Toggle Nodes
    Object.keys(s).forEach(agentId => {
      const node = dashboardElements.nodes[agentId];
      if (node) {
        if (s[agentId].active) {
          node.classList.remove('disabled');
        } else {
          node.classList.add('disabled');
        }
      }
    });

    // Connections: disable lines and particles if nodes are inactive
    toggleConnection('energy', 'maintenance', dashboardElements.connections.energyMaint, dashboardElements.particles.energyMaint);
    toggleConnection('maintenance', 'occupancy', dashboardElements.connections.maintOccup, dashboardElements.particles.maintOccup);
    toggleConnection('occupancy', 'security', dashboardElements.connections.occupSec, dashboardElements.particles.occupSec);
    toggleConnection('energy', 'occupancy', dashboardElements.connections.energyOccup, dashboardElements.particles.energyOccup);
    
    // Loop security back connection
    if (s.security.active && s.maintenance.active) {
      dashboardElements.connections.secMaint.classList.remove('connection-disabled');
    } else {
      dashboardElements.connections.secMaint.classList.add('connection-disabled');
    }
  }

  function toggleConnection(nodeA, nodeB, lineElem, particleElem) {
    if (state.agents[nodeA].active && state.agents[nodeB].active) {
      if (lineElem) lineElem.classList.remove('connection-disabled');
      if (particleElem) particleElem.classList.remove('flow-particle-disabled');
    } else {
      if (lineElem) lineElem.classList.add('connection-disabled');
      if (particleElem) particleElem.classList.add('flow-particle-disabled');
    }
  }


  // ==========================================================================
  // FLOATING AI ASSISTANT CHAT
  // ==========================================================================

  // Open Chat
  chatElements.sidebarAskBtn.addEventListener('click', () => {
    chatElements.panel.classList.add('open');
    state.chatOpen = true;
  });

  // Close Chat
  chatElements.closeBtn.addEventListener('click', () => {
    chatElements.panel.classList.remove('open');
    state.chatOpen = false;
  });

  // Send Trigger
  chatElements.sendBtn.addEventListener('click', handleUserMessage);
  chatElements.inputField.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleUserMessage();
  });

  // Quick prompt buttons
  chatElements.quickBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const prompt = btn.getAttribute('data-question');
      chatElements.inputField.value = prompt;
      handleUserMessage();
    });
  });

  function handleUserMessage() {
    const text = chatElements.inputField.value.trim();
    if (!text) return;
    
    // Clear input
    chatElements.inputField.value = '';
    
    // Append user message
    appendMessage(text, 'user');
    
    // Bot automated typing response
    appendTypingLoader();
    setTimeout(() => {
      removeTypingLoader();
      const response = generateAIResponse(text);
      appendMessage(response, 'bot');
    }, 1000);
  }

  function appendMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-message ${sender === 'user' ? 'user-msg' : 'bot-msg'}`;
    msgDiv.innerHTML = `<div class="msg-bubble">${text}</div>`;
    chatElements.messagesContainer.appendChild(msgDiv);
    chatElements.messagesContainer.scrollTop = chatElements.messagesContainer.scrollHeight;
  }

  function appendTypingLoader() {
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'chat-message bot-msg typing-loader';
    loaderDiv.id = 'typing-loader';
    loaderDiv.innerHTML = `<div class="msg-bubble" style="font-style: italic; color: var(--text-muted);">AI is typing...</div>`;
    chatElements.messagesContainer.appendChild(loaderDiv);
    chatElements.messagesContainer.scrollTop = chatElements.messagesContainer.scrollHeight;
  }

  function removeTypingLoader() {
    const loader = document.getElementById('typing-loader');
    if (loader) loader.remove();
  }

  function generateAIResponse(userText) {
    const query = userText.toLowerCase();
    
    // Check Energy Status
    if (query.includes('energy') || query.includes('utility') || query.includes('savings')) {
      if (state.agents.energy.active) {
        return `<strong>Energy Agent</strong> is actively running. Current stats show a <strong>12.4% Energy Savings</strong> and <strong>₹1.25L Cost Savings</strong> this month. Demand forecasting predicts a power peak at 2:00 PM tomorrow; cooling controls have been pre-scheduled.`;
      } else {
        return `The <strong>Energy Agent</strong> is currently disabled. You can switch it back on in the Modules panel to resume active utility and carbon optimization.`;
      }
    }
    
    // Check Security Status
    if (query.includes('security') || query.includes('safe') || query.includes('alarm')) {
      if (state.agents.security.active) {
        return `<strong>Security Agent</strong> is online. 120 safety events audited. Anomaly detection is functioning at 99.6% accuracy. Access gates are secure, and video telemetry detects zero alerts.`;
      } else {
        return `The <strong>Security Agent</strong> is inactive. Re-activate it from the Modules grid to start monitoring cameras and doors for anomalies.`;
      }
    }
    
    // Check Maintenance Status
    if (query.includes('maintenance') || query.includes('repair') || query.includes('work order')) {
      if (state.agents.maintenance.active) {
        return `<strong>Maintenance Agent</strong> reports 156 work orders resolved this month. A motor bearing temperature spike has been flagged in Air Handler 4, and a preventative check has been scheduled.`;
      } else {
        return `The <strong>Maintenance Agent</strong> is turned off. Telemetry checkups and automated CMMS work order generation are currently paused.`;
      }
    }
    
    // Check Occupancy
    if (query.includes('occup') || query.includes('space') || query.includes('meeting')) {
      if (state.agents.occupancy.active) {
        return `<strong>Occupancy Agent</strong> reports average workspace utilization is at <strong>65%</strong>. Level 3 Conference rooms are currently booked to capacity. Air conditioning adjustments have been signaled to match this load.`;
      } else {
        return `The <strong>Occupancy Agent</strong> is deactivated. Spatial utilization maps and occupancy-based cooling routines are inactive.`;
      }
    }
    
    // Default reply
    return `I am scanning the active modules of <strong>OpsAgent</strong>. We currently have ${Object.values(state.agents).filter(a => a.active).length} agent(s) online. Let me know if you would like me to check on specific HVAC cycles, security alarms, or maintenance logs.`;
  }


  // ==========================================================================
  // ORCHESTRATION EVENT STREAM LOGS (MODAL TERMINAL)
  // ==========================================================================

  // Open Log modal
  dashboardElements.viewOrchestrationBtn.addEventListener('click', () => {
    logModalElements.overlay.classList.add('open');
    state.logsPaused = false;
    logModalElements.pauseBtn.textContent = "Pause Stream";
  });

  // Close Log modal
  logModalElements.closeBtn.addEventListener('click', () => {
    logModalElements.overlay.classList.remove('open');
  });

  // Close modal when clicking outside card
  logModalElements.overlay.addEventListener('click', (e) => {
    if (e.target === logModalElements.overlay) {
      logModalElements.overlay.classList.remove('open');
    }
  });

  // Clear log window
  logModalElements.clearBtn.addEventListener('click', () => {
    logModalElements.logContent.innerHTML = '';
  });

  // Pause / Resume log streams
  logModalElements.pauseBtn.addEventListener('click', () => {
    state.logsPaused = !state.logsPaused;
    logModalElements.pauseBtn.textContent = state.logsPaused ? "Resume Stream" : "Pause Stream";
  });

  // System Event generator loop
  const eventTemplates = {
    energy: [
      "[Energy Agent] Audited electrical feed. Grid consumption reduced by 8kW via smart load balancing.",
      "[Energy Agent] Optimization flag: HVAC ventilation cycles modulated to match current temperature curve.",
      "[Energy Agent] Completed demand forecasting analysis. Solar generation peaking at 62kW.",
      "[Energy Agent] Re-routing backup battery storage for night shift cooling."
    ],
    maintenance: [
      "[Maintenance Agent] Bearing runtime analysis: Fan motor 2 heating rate standard. Safe status.",
      "[Maintenance Agent] Generated preventive work order #8493: Belt replacement for chiller deck B.",
      "[Maintenance Agent] Verified sensor integrity on pressure valves. Calibration holds normal.",
      "[Maintenance Agent] Completed pump wear simulation. Next inspect recommended in 12 days."
    ],
    occupancy: [
      "[Occupancy Agent] Spaces sensor feedback: Room A utilization at 82%. Carbon levels nominal.",
      "[Occupancy Agent] Workspace utilization heatmap updated. Hot desks on Level 2 at capacity.",
      "[Occupancy Agent] Identified vacancy in Training Lab 1. HVAC entering conservation eco-mode.",
      "[Occupancy Agent] Space analytics: Meeting Room C vacated. Triggering cleanup notification."
    ],
    security: [
      "[Security Agent] Anomalies search: Zero alerts on outer access controls.",
      "[Security Agent] Face telemetry verify complete for vendor entry. Pass granted.",
      "[Security Agent] Confirmed perimeter security. Door lock schedule checked.",
      "[Security Agent] Completed perimeter loop verification. All modules green."
    ]
  };

  function appendRandomLog() {
    // Stop if modal isn't open or logs are paused
    if (!logModalElements.overlay.classList.contains('open') || state.logsPaused) return;
    
    // Choose from active agents only
    const activeAgents = Object.keys(state.agents).filter(id => state.agents[id].active);
    
    let lineClass = "system-line";
    let message = "";
    
    if (activeAgents.length === 0 || Math.random() < 0.15) {
      message = `[SYSTEM] Audit loop active. Monitoring ${activeAgents.length} modules...`;
      lineClass = "system-line";
    } else {
      const randomAgent = activeAgents[Math.floor(Math.random() * activeAgents.length)];
      const templates = eventTemplates[randomAgent];
      message = templates[Math.floor(Math.random() * templates.length)];
      lineClass = `${randomAgent}-line`;
    }
    
    // Get timestamp
    const now = new Date();
    const timeStr = `[${now.toTimeString().split(' ')[0]}]`;
    
    // Create element
    const lineDiv = document.createElement('div');
    lineDiv.className = `log-line ${lineClass}`;
    lineDiv.textContent = `${timeStr} ${message}`;
    
    logModalElements.logContent.appendChild(lineDiv);
    logModalElements.logContent.scrollTop = logModalElements.logContent.scrollHeight;
    
    // Limit log lines to 100 to prevent layout slow downs
    while (logModalElements.logContent.childNodes.length > 100) {
      logModalElements.logContent.removeChild(logModalElements.logContent.firstChild);
    }
  }

  // Poll for logs every 2.5 seconds
  setInterval(appendRandomLog, 2500);

});
