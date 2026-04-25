import React, { useState, useEffect } from 'react';
import { ShieldAlert, Send, Loader2, MapPin, AlertTriangle, Users, HeartPulse, Activity } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

function App() {
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [reports, setReports] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [rawText, setRawText] = useState('');

  // Save API key to local storage
  useEffect(() => {
    localStorage.setItem('gemini_api_key', apiKey);
  }, [apiKey]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rawText.trim() || !apiKey) return;

    setIsProcessing(true);

    try {
      const ai = new GoogleGenAI({ apiKey: apiKey });
      const prompt = `
        You are an emergency response AI dispatcher. Analyze the following distress message.
        Extract and return a JSON object with EXACTLY the following structure (do not include markdown blocks like \`\`\`json, just return the raw JSON):
        {
          "type": "string (e.g. Flood, Fire, Medical, Structure Collapse)",
          "severity": "string (must be one of: Critical, High, Medium, Low)",
          "location": "string (the exact location mentioned, or 'Unknown')",
          "peopleInvolved": "number or 'Unknown'",
          "specialNeeds": ["array of strings", "e.g. Oxygen tank, wheelchair"],
          "actionPlan": "string (A 2-sentence immediate action plan for first responders)"
        }

        Distress Message:
        "${rawText}"
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      let jsonStr = response.text.trim();
      // Clean up markdown if any
      if (jsonStr.startsWith('\`\`\`json')) jsonStr = jsonStr.replace(/\`\`\`json/g, '');
      if (jsonStr.startsWith('\`\`\`')) jsonStr = jsonStr.replace(/\`\`\`/g, '');
      jsonStr = jsonStr.trim();

      const parsed = JSON.parse(jsonStr);

      const newReport = {
        id: Date.now().toString(),
        rawText,
        timestamp: new Date().toISOString(),
        ...parsed
      };

      setReports(prev => [newReport, ...prev]);
      setRawText('');
    } catch (error) {
      console.error("Failed to process message:", error);
      alert("Failed to process. Make sure your API key is correct.");
    } finally {
      setIsProcessing(false);
    }
  };

  const getStats = () => {
    return {
      total: reports.length,
      critical: reports.filter(r => r.severity === 'Critical').length,
      high: reports.filter(r => r.severity === 'High').length,
    };
  };

  const stats = getStats();

  return (
    <div className="app-container">
      {/* Sidebar Form */}
      <div className="sidebar">
        <h1><ShieldAlert size={28} /> <span>CrisisLink AI</span></h1>
        
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label>Gemini API Key</label>
          <input 
            type="password" 
            value={apiKey} 
            onChange={(e) => setApiKey(e.target.value)} 
            placeholder="Enter API Key to enable AI..."
          />
        </div>

        <div style={{ flex: 1 }}>
          <form className="report-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Incoming Distress Message / SMS</label>
              <textarea 
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="E.g., Help! The water is rising fast in my house at 123 Main St. My grandma is trapped on the second floor and needs her oxygen tank!"
              />
            </div>
            
            <button type="submit" className="submit-btn" disabled={isProcessing || !apiKey || !rawText.trim()}>
              {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
              {isProcessing ? 'Analyzing with AI...' : 'Process Report'}
            </button>
          </form>
        </div>

        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
          Hack2Skill Solution Challenge 2026 - Rapid Crisis Response
        </div>
      </div>

      {/* Main Dashboard */}
      <div className="dashboard">
        <div className="dashboard-header">
          <h2>Live Dispatch Dashboard</h2>
        </div>

        <div className="stats-row">
          <div className="stat-card">
            <div className="label">Total Incidents</div>
            <div className="value">{stats.total}</div>
          </div>
          <div className="stat-card critical">
            <div className="label">Critical</div>
            <div className="value">{stats.critical}</div>
          </div>
          <div className="stat-card">
            <div className="label">High Priority</div>
            <div className="value">{stats.high}</div>
          </div>
          <div className="stat-card">
            <div className="label">Active Responders</div>
            <div className="value">24</div>
          </div>
        </div>

        {reports.length === 0 ? (
          <div className="empty-state">
            <Activity size={48} opacity={0.5} />
            <p>No active incidents. System is monitoring incoming distress signals.</p>
          </div>
        ) : (
          <div className="incidents-grid">
            {reports.map(report => (
              <div key={report.id} className={`incident-card ${report.severity.toLowerCase()}`}>
                <div className="severity-indicator"></div>
                <div className="card-header">
                  <div className="card-title">{report.type}</div>
                  <div className={`badge ${report.severity.toLowerCase()}`}>{report.severity}</div>
                </div>
                
                <div className="card-body">
                  "{report.rawText}"
                </div>

                <div>
                  <div className="data-row">
                    <MapPin size={16} /> <strong>Location:</strong> {report.location}
                  </div>
                  <div className="data-row">
                    <Users size={16} /> <strong>People:</strong> {report.peopleInvolved}
                  </div>
                  {report.specialNeeds && report.specialNeeds.length > 0 && (
                    <div className="data-row">
                      <HeartPulse size={16} /> <strong>Special Needs:</strong> {report.specialNeeds.join(', ')}
                    </div>
                  )}
                </div>

                <div className="action-plan">
                  <strong>AI Action Plan:</strong>
                  {report.actionPlan}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
