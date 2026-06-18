import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import { 
  BookOpen, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  CheckCircle2, 
  MapPin, 
  Video, 
  UserCheck, 
  FileSpreadsheet, 
  Download, 
  Award, 
  Lock, 
  X, 
  FileText, 
  LayoutDashboard, 
  HelpCircle,
  Clock,
  Briefcase,
  Users,
  ShieldCheck,
  CalendarDays
} from 'lucide-react';

interface GuidePresentationProps {
  onClose?: () => void;
}

export default function GuidePresentation({ onClose }: GuidePresentationProps) {
  const [activeTab, setActiveTab] = useState<'employee' | 'admin' | 'manager'>('employee');
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: "Welcome to Alkan Tanzania",
      subtitle: "Attendance & Payroll Tracker Onboarding Presentation",
      category: "welcome",
      icon: <BookOpen className="w-8 h-8 text-indigo-600 animate-pulse" />,
      content: (
        <div className="space-y-4">
          <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-slate-800 text-xs leading-relaxed">
            <p className="font-semibold text-slate-950 mb-1.5 font-sans">Corporate High-Fidelity Infrastructure</p>
            Alkan Tanzania operates highly reliable attendance control systems utilizing geofenced GPS coordinates, dynamic clocking timers, real-time photographic audits, contract-driven salaries, and immediate supervisor approvals.
          </div>
          <p className="text-xs text-slate-500 font-sans">
            This presentation covers how standard <strong>Employees</strong>, <strong>Reporting Managers</strong>, and <strong>System Administrators</strong> use the app to streamline attendance tracking and payroll processing.
          </p>
          <div className="grid grid-cols-3 gap-2 text-center pt-2">
            <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
              <span className="block text-lg font-bold text-indigo-600 font-mono">100%</span>
              <span className="text-[9px] uppercase font-bold text-slate-400 font-mono tracking-tight">Geofenced</span>
            </div>
            <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
              <span className="block text-lg font-bold text-emerald-600 font-mono">SECURE</span>
              <span className="text-[9px] uppercase font-bold text-slate-400 font-mono tracking-tight">Camera PIN</span>
            </div>
            <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
              <span className="block text-lg font-bold text-purple-600 font-mono">TZS / $</span>
              <span className="text-[9px] uppercase font-bold text-slate-400 font-mono tracking-tight">Dual Currency</span>
            </div>
          </div>
        </div>
      ),
      tip: "Navigate using the helper controls below or select role capsules on specific slides."
    },
    {
      title: "1. Employee Guide: Daily Attendance Logging",
      subtitle: "Standard Geolocation & Visual Check-in Sequence",
      category: "employee",
      icon: <Clock className="w-8 h-8 text-teal-600" />,
      content: (
        <div className="space-y-4 text-xs">
          <p className="text-slate-600 font-sans text-xs">
            To start your shift, follow these standard steps from your secure employee dashboard:
          </p>
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5 bg-slate-50 p-2 rounded-xl border border-slate-100">
              <span className="bg-teal-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 font-mono">1</span>
              <div>
                <strong className="text-slate-800 font-sans block">Identify Geolocation Site</strong>
                <span className="text-slate-505 block text-[11px]">Select your physical deployment site (e.g., Dar es Salaam Head Office, Arusha Office) or leaves. The system auto-validates whether your GPS coords are within range!</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5 bg-slate-50 p-2 rounded-xl border border-slate-100">
              <span className="bg-teal-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 font-mono">2</span>
              <div>
                <strong className="text-slate-800 font-sans block">Trigger Live Camera Snap</strong>
                <span className="text-slate-505 block text-[11px]">Allow browser camera permission. Record a quick verified photographic snap that binds with the attendance timeline to prevent buddy-punching.</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5 bg-slate-50 p-2 rounded-xl border border-slate-100">
              <span className="bg-teal-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 font-mono">3</span>
              <div>
                <strong className="text-slate-800 font-sans block">Clock In & Start Duty</strong>
                <span className="text-slate-505 block text-[11px]">Add any text notes for your shift, confirm, and verify that the ticking workspace timer begins increments. Repeat the sequence to <strong>Clock Out</strong> when finished.</span>
              </div>
            </div>
          </div>
        </div>
      ),
      tip: "You will see a green 'IN' status badge once clocked in successfully."
    },
    {
      title: "2. Employee Guide: Leaves, Ratings & Passwords",
      subtitle: "Sick & Annual Leaves Management Drawer",
      category: "employee",
      icon: <CalendarDays className="w-8 h-8 text-indigo-600" />,
      content: (
        <div className="space-y-3.5 text-xs">
          <p className="text-slate-600 leading-relaxed font-sans">
            Under the consolidated <strong>Enterprise Action Dropbox</strong> on your portal, you can handle standard administrative tasks:
          </p>
          
          <div className="space-y-2">
            <div className="p-3 bg-white border rounded-xl shadow-xs border-indigo-100">
              <div className="flex justify-between items-center text-[9px] font-black font-mono uppercase text-slate-400">
                <span>🌴 Sick & Annual Leaves Tracker</span>
                <span className="text-emerald-700 bg-emerald-50 px-1 py-0.2 rounded font-sans text-[8px]">Current Year Active</span>
              </div>
              <p className="text-slate-600 text-[11px] mt-1">
                Monitor your remaining leave allowances (e.g. 21 days annual, 14 days sick). Submit a digital request by setting leave mode in the geofence drop-down, then register. Exceeding your allowance will show warning status banners.
              </p>
            </div>

            <div className="p-3 bg-white border rounded-xl shadow-xs border-indigo-100">
              <div className="text-[9px] font-black font-mono uppercase text-slate-400">
                ⭐ Performance Evaluation Tape
              </div>
              <p className="text-slate-600 text-[11px] mt-1">
                View quarterly metrics on punctuality, productivity, and adherence to company policies shared directly by your administrator.
              </p>
            </div>

            <div className="p-3 bg-white border rounded-xl shadow-xs border-indigo-100/60">
              <div className="text-[9px] font-black font-mono uppercase text-slate-400">
                🔒 Portal Access Settings
              </div>
              <p className="text-slate-600 text-[11px] mt-1">
                Update your secured portal access password immediately if you are using your initial temporary email PIN.
              </p>
            </div>
          </div>
        </div>
      ),
      tip: "Your shift logs ledgers are also nested under the workspace console drop-down for tidy desktop viewing!"
    },
    {
      title: "3. Supervisor Guide: Team Leaf Management",
      subtitle: "Managing Direct Reports, Approval Chains and Decisions",
      category: "manager",
      icon: <CheckCircle2 className="w-8 h-8 text-emerald-600" />,
      content: (
        <div className="space-y-4 text-xs">
          <p className="text-slate-600 font-sans leading-relaxed">
            If you are flagged as a <strong>Supervisor</strong> or <strong>Manager</strong> (assigned in employee contracts), an exclusive management console activates for you:
          </p>
          
          <div className="bg-emerald-50/40 border border-emerald-100 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-600" />
              <strong className="text-slate-800 uppercase text-[10px] tracking-wide font-mono">Team Leaves Approval Console</strong>
            </div>
            
            <ul className="space-y-1.5 list-disc pl-3.5 text-[11px] text-slate-600">
              <li>Review employee requests for annual and sick leave days instantly.</li>
              <li>Filter down to see notes submitted by employees explaining their absences.</li>
              <li>Approve or reject requests on the fly; the employee's active records updates in real-time.</li>
              <li>View action history logs showing previous decision stamps.</li>
            </ul>
          </div>

          <p className="text-[11px] text-slate-500 font-mono bg-white p-2 border rounded-xl text-center">
            💡 Set manager ties by assigning a staff ID as "Reporting Supervisor" in contract updates.
          </p>
        </div>
      ),
      tip: "Approved leaves are automatically factored in so payroll deduction penalties are bypassed."
    },
    {
      title: "4. Administrator Guide: Dashboard Overview",
      subtitle: "Overseeing Operations, Contracts & Dynamic Performance",
      category: "admin",
      icon: <LayoutDashboard className="w-8 h-8 text-indigo-900" />,
      content: (
        <div className="space-y-3.5 text-xs">
          <p className="text-slate-600 leading-relaxed font-sans">
            As an <strong>Administrator</strong>, you control the operational backend via the secure Admin Panel:
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 rounded-xl border">
              <strong className="text-indigo-900 block font-sans mb-1 uppercase text-[9px] tracking-wide font-mono">Contract Configuration</strong>
              <p className="text-slate-600 text-[11px]">
                Define base salary parameters, currencies (TZS/USD), extra site allowances, daily working hours boundaries, and leave allowances.
              </p>
            </div>
            
            <div className="p-3 bg-slate-50 rounded-xl border">
              <strong className="text-indigo-900 block font-sans mb-1 uppercase text-[9px] tracking-wide font-mono">Continuous Evaluations</strong>
              <p className="text-slate-600 text-[11px]">
                Review punctuality stats and transmit official feedback logs detailing corporate guidelines standard evaluations with visual stars.
              </p>
            </div>
          </div>

          <p className="text-slate-605 font-sans">
            You can add, edit, or delete employee logins and active credentials securely. The portal uses real-time Firestore triggers to sync changes inside active sessions.
          </p>
        </div>
      ),
      tip: "Temporary account password setups are automatically formulated using the employee's 4-digit PIN code!"
    },
    {
      title: "5. Administrator Guide: Payroll & Exports",
      subtitle: "Generating Compliance Reports and Ledger Exports",
      category: "admin",
      icon: <FileSpreadsheet className="w-8 h-8 text-emerald-700 font-black animate-pulse" />,
      content: (
        <div className="space-y-4 text-xs">
          <p className="text-slate-600 font-sans leading-relaxed">
            The payroll engine handles automatic real-time calculation of salaries, site allowances, overtime, and leave deducible penalties.
          </p>
          
          <div className="p-3.5 bg-emerald-50/30 border border-emerald-100 rounded-2.5xl space-y-2">
            <div className="flex items-center gap-1.5 text-emerald-.5 font-bold uppercase text-[9px] tracking-widest font-mono">
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Spreadsheet Export Protocol</span>
            </div>
            
            <p className="text-slate-620 text-[11px]">
              Tap the **"Export CSV Ledger"** button inside the Payroll section. This produces a raw, audit-ready Excel-compatible `.csv` payload containing complete shift durations, geofence compliance flags, accrued values, bonuses, and tax deductions.
            </p>
          </div>
          
          <p className="text-slate-500 font-sans tracking-tight leading-normal">
            Ensure your computer local decimal settings match standards to open the exported files cleanly in Microsoft Excel or Google Sheets.
          </p>
        </div>
      ),
      tip: "Calculated allowances and deductions are displayed in the chosen portal currency dynamically."
    },
    {
      title: "6. Interactive Sandbox FAQ & Rules",
      subtitle: "Troubleshooting Guide and Common Operating Scenarios",
      category: "welcome",
      icon: <HelpCircle className="w-8 h-8 text-pink-600" />,
      content: (
        <div className="space-y-3.5 text-xs">
          <div className="space-y-2">
            <details className="bg-slate-50 border p-2 rounded-xl text-slate-700 cursor-pointer hover:bg-slate-100 transition">
              <summary className="font-bold text-slate-800 focus:outline-none focus:ring-0">🧭 What if the GPS coordinate says 'Out of Range'?</summary>
              <div className="mt-1.5 pl-2 border-l-2 border-indigo-400 text-slate-600 text-[11px]">
                To maintain policy, shift clocking requires being within geographical geofences. If you are on an off-site assignment or standard allowances apply, enter details in custom text boxes and consult your supervisor.
              </div>
            </details>

            <details className="bg-slate-50 border p-2 rounded-xl text-slate-700 cursor-pointer hover:bg-slate-100 transition">
              <summary className="font-bold text-slate-800 focus:outline-none">🔒 How do I recover a forgotten Password or system PIN?</summary>
              <div className="mt-1.5 pl-2 border-l-2 border-indigo-400 text-slate-600 text-[11px]">
                Your administrator has the override authority to inspect or reconfigure your account details/PIN via the admin portal backend.
              </div>
            </details>

            <details className="bg-slate-50 border p-2 rounded-xl text-slate-700 cursor-pointer hover:bg-slate-100 transition" open>
              <summary className="font-bold text-slate-800 focus:outline-none">📸 Is Camera verification mandatory?</summary>
              <div className="mt-1.5 pl-2 border-l-2 border-indigo-400 text-slate-600 text-[11px]">
                Yes, Alkan payroll transparency standards require taking a verification photograph on check-in or clock-out to ensure compliant audit trails.
              </div>
            </details>
          </div>
        </div>
      ),
      tip: "We recommend updating your default login credentials right on your first portal sign-in."
    }
  ];

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
    }
  };

  const [exportingPDF, setExportingPDF] = useState(false);

  const handleExportPDF = () => {
    setExportingPDF(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      const contentWidth = pageWidth - (margin * 2);

      let currentY = 25;

      const addPageDecorations = (pageNum: number, totalPages: number) => {
        doc.setFillColor(30, 58, 138); 
        doc.rect(0, 0, pageWidth, 5, 'F');
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("Alkan Tanzania • Attendance & Payroll Tracker System Manual", margin, pageHeight - 12);
        doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin - 15, pageHeight - 12);
        
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16);
      };

      // ==========================================
      // PAGE 1: COVER PAGE
      // ==========================================
      doc.setFillColor(30, 41, 59);
      doc.rect(margin, currentY, contentWidth, 35, 'F');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.text("ALKAN TANZANIA", margin + 10, currentY + 15);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(52, 211, 153);
      doc.text("CORPORATE WORKSPACE ATTENDANCE & PAYROLL PORTAL", margin + 10, currentY + 25);
      
      currentY += 48;
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(15, 23, 42);
      doc.text("System User Guide", margin, currentY);
      currentY += 8;
      doc.text("& Onboarding Manual", margin, currentY);
      
      currentY += 12;
      
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(1.5);
      doc.line(margin, currentY, margin + 40, currentY);
      
      currentY += 12;
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      const introText = "This comprehensive handbook serves as the stable compliance manual and orientation platform for Alkan Tanzania employees, supervisors, and administrators. It details operational check-in, leave application frameworks, performance rating scorecards, and administrative payroll reports.";
      const splitIntro = doc.splitTextToSize(introText, contentWidth);
      doc.text(splitIntro, margin, currentY);
      currentY += splitIntro.length * 5.5 + 8;
      
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, currentY, contentWidth, 54, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.rect(margin, currentY, contentWidth, 54, 'S');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 58, 138);
      doc.text("SYSTEM PILLARS & COMPLIANCE RULES", margin + 8, currentY + 8);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      
      doc.text("• Geofenced GPS validation assures exact coordinate range matching.", margin + 8, currentY + 18);
      doc.text("• Secure Camera snapshots ensure photographic check-in audit trails.", margin + 8, currentY + 26);
      doc.text("• Dual-currency (TZS and USD) options with site-specific extra bonuses.", margin + 8, currentY + 34);
      doc.text("• Supervised leave frameworks automate accurate penalty deduction overrides.", margin + 8, currentY + 42);
      
      currentY += 66;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text(`Document Version: 2.1.0 • Stable Release`, margin, currentY);
      doc.text(`Downloaded: ${new Date().toLocaleDateString()}`, margin, currentY + 5);
      
      addPageDecorations(1, 4);

      // ==========================================
      // PAGE 2: EMPLOYEE GUIDE - DAILY LOGGING
      // ==========================================
      doc.addPage();
      currentY = 20;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text("1. Employee Guide: Daily Attendance Logging", margin, currentY);
      
      currentY += 6;
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(0.8);
      doc.line(margin, currentY, margin + 120, currentY);
      
      currentY += 10;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      const loggingIntro = "Alkan Tanzania tracking software provides custom geolocation coordinates authorization. Daily logging is simple, straightforward and can be executed via the central portal on any responsive desktop or mobile browser. Follow this sequence:";
      const splitLogIntro = doc.splitTextToSize(loggingIntro, contentWidth);
      doc.text(splitLogIntro, margin, currentY);
      currentY += splitLogIntro.length * 5.5 + 8;

      const steps = [
        {
          num: "1",
          title: "Identify Geolocation Site",
          desc: "Select your active deployment work site (such as Dar es Salaam HQ or Arusha Office) from the geographic dropdown menu. The application program automatically evaluates current GPS precision to ensure you are within the safe compliance boundaries."
        },
        {
          num: "2",
          title: "Trigger Live Camera Snapshot",
          desc: "Allow secure camera permissions when requested by the browser. Face the camera capture view cleanly to take a registration photograph. This visual feedback trail prevents fraudulent employee 'buddy punching' and solidifies payroll transparency."
        },
        {
          num: "3",
          title: "Clock In and Log Shifts",
          desc: "Add optional detailed text notes concerning your daily workplace activities, then click standard Clock In. The workspace system will dynamically begin counting your active hours. Be sure to repeat this sequence to Clock Out cleanly at shift end."
        }
      ];

      steps.forEach((step) => {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, currentY, contentWidth, 24, 'F');
        doc.setDrawColor(241, 245, 249);
        doc.rect(margin, currentY, contentWidth, 24, 'S');
        
        doc.setFillColor(13, 148, 136);
        doc.ellipse(margin + 8, currentY + 12, 5, 5, 'F');
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text(step.num, margin + 7, currentY + 13.5);
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(15, 23, 42);
        doc.text(step.title, margin + 18, currentY + 8);
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        
        const splitDesc = doc.splitTextToSize(step.desc, contentWidth - 24);
        doc.text(splitDesc, margin + 18, currentY + 14);
        
        currentY += 28;
      });

      addPageDecorations(2, 4);

      // ==========================================
      // PAGE 3: LEAVES & SUPERVISOR WORKFLOWS
      // ==========================================
      doc.addPage();
      currentY = 20;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text("2. Leaves Management & Supervisor Workflows", margin, currentY);
      
      currentY += 6;
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(0.8);
      doc.line(margin, currentY, margin + 120, currentY);
      
      currentY += 10;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text("Employee Leaves tracking panel", margin, currentY);
      
      currentY += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      const leavesExplanation = "Within the Action Dropbox framework, employees monitor standard annual (21 days) or sick (14 days) allowance quotas. If sick leave is selected, the required geofence validation turns into an offline illness note request, allowing standard logs registration from home. Exceeding leave limit numbers displays red alert banners.";
      const splitLeaves = doc.splitTextToSize(leavesExplanation, contentWidth);
      doc.text(splitLeaves, margin, currentY);
      currentY += splitLeaves.length * 5 + 10;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text("Manager / Supervisor Approval Engine", margin, currentY);

      currentY += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      const supervisorText = "When designated as an active supervisor in the admin employee records system, standard employees receive permission to access an interactive team leaves control panel. Supervisors can evaluate notes and click Approval or Reject triggers. Revisions automatically synchronize employee accounts to bypass calculated payroll penalties.";
      const splitSupervisor = doc.splitTextToSize(supervisorText, contentWidth);
      doc.text(splitSupervisor, margin, currentY);
      currentY += splitSupervisor.length * 5 + 10;

      doc.setFillColor(240, 253, 250);
      doc.rect(margin, currentY, contentWidth, 30, 'F');
      doc.setDrawColor(204, 251, 241);
      doc.rect(margin, currentY, contentWidth, 30, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(13, 148, 136);
      doc.text("SUPERVISOR PAIRING", margin + 6, currentY + 8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(15, 118, 110);
      const pairingText = "Tip for Administrators: To pair a team lead, update the target employee contract record and enter the Manager's physical ID as 'Reporting Supervisor ID'. Approved leaves automatically bypass daily hourly penalties.";
      const splitPairing = doc.splitTextToSize(pairingText, contentWidth - 12);
      doc.text(splitPairing, margin + 6, currentY + 14);

      addPageDecorations(3, 4);

      // ==========================================
      // PAGE 4: ADMIN MODULES & FAQ
      // ==========================================
      doc.addPage();
      currentY = 20;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text("3. Administrator Control & Troubleshooting FAQ", margin, currentY);
      
      currentY += 6;
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(0.8);
      doc.line(margin, currentY, margin + 120, currentY);
      
      currentY += 10;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text("Payroll Ledger Spreadsheet Exports", margin, currentY);

      currentY += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      const payrollExportNote = "By accessing the central Payroll ledger grid, administrators can view live summaries in TZS or USD. To produce offline evidence spreadsheets, select 'Export CSV Ledger'. Open the downloaded payload using Microsoft Excel, ensuring standard delimiter guidelines match Tanzania local formats.";
      const splitExport = doc.splitTextToSize(payrollExportNote, contentWidth);
      doc.text(splitExport, margin, currentY);
      currentY += splitExport.length * 5 + 10;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text("Troubleshooting FAQs", margin, currentY);
      
      currentY += 6;
      
      const FAQs = [
        {
          q: "🧭 What if the GPS coordinate says 'Out of Range'?",
          a: "Shift check-ins mandate being in standard geofences. If on approved offsite assignment, register clock details with description notes and notify your supervisor."
        },
        {
          q: "🔒 How do I recover a forgotten Password or system PIN?",
          a: "Your system administrators have absolute override authority to inspect, update or reset employee logins, passwords or PIN keys dynamically."
        },
        {
          q: "📸 Is photo check-in verification mandatory?",
          a: "Yes, Alkan payroll transparency standards require taking verification photos on clock-in and clock-out to maintain auditability."
        }
      ];

      FAQs.forEach((faq) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(faq.q, margin, currentY);
        currentY += 5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        const splitA = doc.splitTextToSize(faq.a, contentWidth - 4);
        doc.text(splitA, margin + 4, currentY);
        currentY += splitA.length * 4.5 + 6;
      });

      addPageDecorations(4, 4);

      doc.save('Alkan_Tanzania_System_Manual.pdf');
    } catch (e) {
      console.error(e);
    } finally {
      setTimeout(() => setExportingPDF(false), 800);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 text-slate-900 font-sans">
      <div className="bg-white rounded-3xl w-full max-w-2xl border-2 border-slate-200 shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
        
        {/* Header line info */}
        <div className="bg-gradient-to-r from-indigo-900 to-indigo-800 text-white px-6 py-4 flex items-center justify-between shadow-md shrink-0 gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 p-2 rounded-xl">
              <BookOpen className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest font-mono">Guide Presentation</span>
              <h2 className="text-sm font-bold tracking-tight uppercase">Corporate Onboarding Manual</h2>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPDF}
              disabled={exportingPDF}
              className="p-1 px-2.5 rounded-lg bg-rose-600/30 hover:bg-rose-600 text-rose-200 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-mono font-bold border border-rose-500/20 active:scale-95 duration-100 disabled:opacity-50"
              title="Export Full Presentation Manual to secure PDF document (.pdf)"
            >
              <Download className="w-3.5 h-3.5" />
              {exportingPDF ? 'PRINTING...' : 'EXPORT PDF'}
            </button>

            <button 
              onClick={onClose}
              className="p-1 px-2.5 rounded-lg bg-indigo-950/40 hover:bg-indigo-950 text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-mono font-bold"
              id="close-guide-presentation"
            >
              <X className="w-3.5 h-3.5" />
              CLOSE
            </button>
          </div>
        </div>

        {/* Slide Progress Indicator Top bar */}
        <div className="w-full bg-slate-100 h-1.5 flex shrink-0">
          {slides.map((_, idx) => (
            <div 
              key={idx} 
              className={`flex-1 transition-all duration-300 ${idx <= currentSlide ? 'bg-indigo-600' : 'bg-slate-200'}`}
            />
          ))}
        </div>

        {/* Dynamic Slides Viewport Pane */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          
          {/* Active slide layout */}
          <div className="space-y-4">
            
            {/* Upper Slide Info */}
            <div className="flex items-center gap-4 border-b border-slate-100 pb-3">
              <div className="p-3.5 bg-indigo-50 border border-indigo-100/60 rounded-2xl shrink-0">
                {slides[currentSlide].icon}
              </div>
              <div className="space-y-0.5">
                <span className="bg-indigo-100 text-indigo-800 text-[8px] font-black uppercase px-2 py-0.5 rounded-full font-sans tracking-wide">
                  Slide {currentSlide + 1} of {slides.length} • {slides[currentSlide].category}
                </span>
                <h3 className="text-sm font-black text-slate-900 font-sans tracking-tight uppercase leading-snug">
                  {slides[currentSlide].title}
                </h3>
                <p className="text-[11px] text-slate-400 font-sans font-medium">
                  {slides[currentSlide].subtitle}
                </p>
              </div>
            </div>

            {/* Inner Slide Dynamic content render */}
            <div className="min-h-[220px] max-h-[380px] overflow-y-auto pr-1">
              {slides[currentSlide].content}
            </div>

            {/* Pro Tips Box */}
            {slides[currentSlide].tip && (
              <div className="bg-amber-50/50 border border-amber-100 p-2 text-[10px] text-amber-800 font-mono rounded-lg flex items-center gap-2">
                <span className="bg-amber-100 px-1 py-0.2 rounded font-sans font-bold uppercase text-[8px]">TIP</span>
                <span>{slides[currentSlide].tip}</span>
              </div>
            )}

          </div>

        </div>

        {/* Slide Navigation panel bottom section */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
          
          {/* Progress dots */}
          <div className="flex items-center gap-1.5 md:gap-2">
            {slides.map((_, idx) => (
              <button 
                key={idx}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${idx === currentSlide ? 'bg-indigo-600 scale-125' : 'bg-slate-300 hover:bg-slate-400'}`}
                title={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

          {/* Steps Back/Next Trigger buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              disabled={currentSlide === 0}
              className={`px-3 py-2 border-2 rounded-xl text-xs font-bold font-sans flex items-center gap-1 transition ${currentSlide === 0 ? 'border-slate-100 text-slate-300 bg-slate-55 pointer-events-none' : 'border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer active:scale-95'}`}
            >
              <ChevronLeft className="w-4 h-4" />
              BACK
            </button>

            {currentSlide === slides.length - 1 ? (
              <button
                onClick={onClose}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 font-bold font-sans text-xs text-white rounded-xl flex items-center gap-1 transition shadow-xs cursor-pointer active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                GET STARTED
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 font-bold font-sans text-xs text-white rounded-xl flex items-center gap-1 transition shadow-xs cursor-pointer active:scale-95"
              >
                NEXT SLIDE
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
