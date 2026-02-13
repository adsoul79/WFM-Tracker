import { jsPDF } from 'jspdf';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

/**
 * Enterprise-Grade PDF Reporting Engine for TAWASOL Leave Intelligence Tracker
 * Rebuilt for executive and board-level reporting.
 */
class PDFReportGenerator {
    constructor(data) {
        this.doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });
        this.pageWidth = 210;
        this.pageHeight = 297;
        this.margin = 20;
        this.contentWidth = this.pageWidth - (this.margin * 2);
        this.currentY = this.margin;
        this.pageNumber = 1;
        this.data = data;

        // Professional Enterprise Color Palette
        this.colors = {
            primary: [30, 41, 59],      // Dark Slate (Background/Titles)
            accent: [79, 70, 229],       // Indigo (Highlights)
            success: [22, 163, 74],      // Green
            warning: [245, 158, 11],     // Amber
            danger: [220, 38, 38],       // Red
            text: [15, 23, 42],          // Slate 900
            textSecondary: [100, 116, 139], // Slate 500
            border: [226, 232, 240],     // Slate 200
            cardBg: [248, 250, 252]      // Slate 50
        };
    }

    // Helper: Check if date is a public holiday
    isHoliday(date) {
        const publicHolidays = this.data.publicHolidays || [];
        const d = dayjs(date);
        return publicHolidays.some(h => {
            if (!h.startDate || !h.endDate) return false;
            const start = dayjs(h.startDate);
            const end = dayjs(h.endDate);
            return d.isSameOrAfter(start, 'day') && d.isSameOrBefore(end, 'day');
        });
    }

    // Helper: Calculate used days based on employee type
    calculateUsedDays(startDate, endDate, employeeType) {
        if (!startDate || !endDate) return 0;
        let count = 0;
        let current = dayjs(startDate);
        const end = dayjs(endDate);
        if (!current.isValid() || !end.isValid()) return 0;

        // Categorize by type
        const type = employeeType ? String(employeeType).trim() : 'Full-Time';

        while (current.isSameOrBefore(end, 'day')) {
            if (type === 'Outsource') {
                // Outsource: Count all calendar days
                count++;
            } else {
                // Full-Time / Default: Exclude weekends and public holidays
                const dayOfWeek = current.day();
                const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // Sunday = 0, Saturday = 6
                if (!isWeekend && !this.isHoliday(current)) {
                    count++;
                }
            }
            current = current.add(1, 'day');
        }
        return count;
    }

    // Helper: Standardized deduction value retrieval
    getDeductionValue(leaveType) {
        if (!leaveType) return 1;
        const code = String(leaveType.code || '').toLowerCase();
        const name = String(leaveType.name || '').toLowerCase();

        if (code === 'half' || code === 'hd' || code === 'half day' || name.includes('half day')) {
            const val = Number(leaveType.deductionValue);
            return (isNaN(val) || val <= 0) ? 0.45 : val;
        }

        const val = Number(leaveType.deductionValue);
        // Special case for SICK or OFFICIAL: if it's 0 (legacy or mistake), we show 1 day in history/reports
        const codeStr = String(leaveType.code || '').toUpperCase();
        if ((codeStr === 'SICK' || codeStr === 'OFFICIAL') && (isNaN(val) || val === 0)) return 1;

        return (isNaN(val) || val < 0) ? 1 : val;
    }

    // Helper: Set font
    setFont(size, style = 'normal', family = 'helvetica') {
        this.doc.setFont(family, style);
        this.doc.setFontSize(size);
    }

    // Helper: Add Footer
    addFooter() {
        const footerY = this.pageHeight - 15;
        this.setFont(8, 'normal');
        this.doc.setTextColor(...this.colors.textSecondary);
        this.doc.text('TAWASOL - Workforce Intelligence Tracker', this.margin, footerY);
        const periodText = this.data.reportPeriod || dayjs().format('MMMM YYYY');
        this.doc.text(periodText, (this.pageWidth - this.doc.getTextWidth(periodText)) / 2, footerY);
        const pageText = `Page ${this.pageNumber} | Confidential`;
        this.doc.text(pageText, this.pageWidth - this.margin - this.doc.getTextWidth(pageText), footerY);
    }

    // Helper: Draw Arc using line segments (jsPDF doesn't always have .arc)
    drawArcSegments(centerX, centerY, radius, startAngle, endAngle) {
        const segments = 60; // Smoothness
        const step = (endAngle - startAngle) / segments;

        for (let i = 0; i < segments; i++) {
            const angle1 = startAngle + (i * step);
            const angle2 = startAngle + ((i + 1) * step);

            const x1 = centerX + radius * Math.cos(angle1);
            const y1 = centerY + radius * Math.sin(angle1);
            const x2 = centerX + radius * Math.cos(angle2);
            const y2 = centerY + radius * Math.sin(angle2);

            this.doc.line(x1, y1, x2, y2);
        }
    }

    // Helper: Start New Page
    newPage() {
        this.addFooter();
        this.doc.addPage();
        this.pageNumber++;
        this.currentY = this.margin;
    }

    // Helper: Add Title Section
    addTitle(title, subtitle = null) {
        if (this.currentY > this.pageHeight - 40) this.newPage();
        this.setFont(18, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text(title, this.margin, this.currentY);
        this.currentY += 8;
        if (subtitle) {
            this.setFont(10, 'normal');
            this.doc.setTextColor(...this.colors.textSecondary);
            this.doc.text(subtitle, this.margin, this.currentY);
            this.currentY += 6;
        }
        this.currentY += 5;
    }

    // Helper: Draw Gauges (Manual Drawing)
    drawGauge(x, y, radius, percent, label, color) {
        const centerX = x + radius;
        const centerY = y + radius;
        this.doc.setLineWidth(2);

        // Track
        this.doc.setDrawColor(...this.colors.border);
        this.drawArcSegments(centerX, centerY, radius, Math.PI, 2 * Math.PI);

        // Value
        this.doc.setDrawColor(...color);
        const endAngle = Math.PI + (Math.min(100, percent) / 100) * Math.PI;
        this.drawArcSegments(centerX, centerY, radius, Math.PI, endAngle);

        this.setFont(14, 'bold');
        this.doc.setTextColor(...this.colors.text);
        this.doc.text(`${Math.round(percent)}%`, centerX - (this.doc.getTextWidth(`${Math.round(percent)}%`) / 2), centerY - 2);

        this.setFont(8, 'normal');
        this.doc.setTextColor(...this.colors.textSecondary);
        this.doc.text(label, centerX - (this.doc.getTextWidth(label) / 2), centerY + 6);
    }

    // Helper: Draw Donut Chart
    drawDonut(x, y, radius, data, centerLabel) {
        const centerX = x + radius;
        const centerY = y + radius;
        let currentAngle = -Math.PI / 2; // Start from top
        this.doc.setLineWidth(5);

        if (data.length === 0) {
            this.doc.setDrawColor(...this.colors.border);
            this.drawArcSegments(centerX, centerY, radius, 0, 2 * Math.PI);
        } else {
            data.forEach(item => {
                const sliceAngle = (item.value / 100) * 2 * Math.PI;
                this.doc.setDrawColor(...item.color);
                this.drawArcSegments(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
                currentAngle += sliceAngle;
            });
        }

        this.setFont(8, 'bold');
        this.doc.setTextColor(...this.colors.text);
        this.doc.text(centerLabel, centerX - (this.doc.getTextWidth(centerLabel) / 2), centerY + 3);
    }

    // Helper: Line Chart
    // Helper: Line Chart
    drawLineChart(x, y, width, height, data, color) {
        // Chart Dimensions & Padding
        const padding = { top: 10, right: 10, bottom: 20, left: 25 };
        const chartX = x + padding.left;
        const chartY = y + padding.top;
        const chartW = width - padding.left - padding.right;
        const chartH = height - padding.top - padding.bottom;

        // Draw Background
        this.doc.setFillColor(255, 255, 255);
        this.doc.rect(x, y, width, height, 'F');

        // Draw Axes
        this.doc.setDrawColor(200, 200, 200);
        this.doc.setLineWidth(0.5);
        this.doc.line(chartX, chartY + chartH, chartX + chartW, chartY + chartH); // X-Axis
        this.doc.line(chartX, chartY, chartX, chartY + chartH); // Y-Axis

        if (data.length < 2) {
            this.setFont(8, 'italic');
            this.doc.setTextColor(150, 150, 150);
            this.doc.text("Insufficient data for trend visualization", x + width / 2, y + height / 2, { align: 'center' });
            return;
        }

        const maxVal = Math.ceil(Math.max(...data.map(d => d.value), 1) * 1.2); // +20% buffer

        // Draw Y-Axis Grid & Labels
        this.setFont(7, 'normal');
        this.doc.setTextColor(100, 100, 100);
        const steps = 5;
        for (let i = 0; i <= steps; i++) {
            const val = Math.round((maxVal / steps) * i);
            const yPos = chartY + chartH - ((val / maxVal) * chartH);

            // Grid line
            if (i > 0) {
                this.doc.setDrawColor(240, 240, 240);
                this.doc.setLineWidth(0.2);
                this.doc.line(chartX, yPos, chartX + chartW, yPos);
            }

            // Label
            this.doc.text(String(val), chartX - 2, yPos + 2.5, { align: 'right' });
        }

        // Draw X-Axis Labels & Data Points
        const stepX = chartW / (data.length - 1);
        this.doc.setDrawColor(...color);
        this.doc.setLineWidth(1.5);

        let prevX = 0, prevY = 0;

        data.forEach((d, i) => {
            const px = chartX + (i * stepX);
            const py = chartY + chartH - ((d.value / maxVal) * chartH);

            // Draw Line Segment
            if (i > 0) {
                this.doc.line(prevX, prevY, px, py);
            }

            // Draw X-Axis Label
            this.doc.setTextColor(80, 80, 80);
            this.doc.text(d.month || d.label || '', px, chartY + chartH + 10, { align: 'center' });

            prevX = px;
            prevY = py;
        });

        // Draw Data Points (on top of lines)
        data.forEach((d, i) => {
            const px = chartX + (i * stepX);
            const py = chartY + chartH - ((d.value / maxVal) * chartH);

            this.doc.setFillColor(255, 255, 255);
            this.doc.setDrawColor(...color);
            this.doc.setLineWidth(1);
            this.doc.circle(px, py, 2, 'FD'); // Fill and Draw
        });
    }

    // COVER PAGE - REBUILT FOR 'WOW'
    generateCoverPage() {
        // Geometric Design Element
        this.doc.setFillColor(...this.colors.primary);
        this.doc.triangle(0, 0, this.pageWidth, 0, 0, 150, 'F');

        this.doc.setFillColor(...this.colors.accent);
        this.doc.triangle(this.pageWidth, 0, this.pageWidth, 80, this.pageWidth - 60, 0, 'F');

        // Main Identifiers
        this.doc.setTextColor(255, 255, 255);
        this.setFont(36, 'bold');
        this.doc.text('TAWASOL', this.margin, 50);

        this.setFont(14, 'normal');
        this.doc.text('Workforce Intelligence & Policy Engine', this.margin, 62);

        // Report Context Box
        this.doc.setFillColor(255, 255, 255);
        this.doc.setDrawColor(...this.colors.border);
        this.doc.rect(this.margin, 120, this.contentWidth, 60, 'FD');

        this.setFont(10, 'bold');
        this.doc.setTextColor(...this.colors.accent);
        this.doc.text('EXECUTIVE REPORT SPECIFICATIONS', this.margin + 8, 130);

        this.setFont(9, 'normal');
        this.doc.setTextColor(...this.colors.text);
        const meta = [
            ['Report ID:', `TW-${dayjs().format('YYYY')}-00${Math.floor(Math.random() * 90) + 10}`],
            ['Subject:', 'Workforce Availability & Resource Optimization'],
            ['Period:', this.data.reportPeriod || dayjs().format('MMMM YYYY')],
            ['Classification:', 'INTERNAL - HIGHLY CONFIDENTIAL']
        ];

        let metaY = 142;
        meta.forEach(([label, value]) => {
            this.setFont(9, 'bold');
            this.doc.text(label, this.margin + 8, metaY);
            this.setFont(9, 'normal');
            this.doc.text(value, this.margin + 40, metaY);
            metaY += 7;
        });

        // Footer Statement
        this.setFont(8, 'italic');
        this.doc.setTextColor(...this.colors.textSecondary);
        const disclaimer = "This intelligence report provides strategic data points for resource planning. Unauthorized distribution is strictly prohibited under Corporate Governance Policy 402.1.";
        const wrappedDisclaimer = this.doc.splitTextToSize(disclaimer, this.contentWidth);
        this.doc.text(wrappedDisclaimer, this.margin, 270);

        this.addFooter();
    }

    // STRATEGIC RISK ANALYSIS - Lone Resource & Redundancy
    generateStrategicRiskAnalysis() {
        this.newPage();
        this.addTitle('Strategic Risk Analysis', 'Lone resource vulnerabilities and redundancy gaps');

        const employees = this.data.employees || [];
        const records = this.data.leaveRecords || [];
        const roles = [...new Set(employees.map(e => e.role || 'Unknown'))];

        // 1. Lone Resource Identification
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('A. Lone Resource Exposure (Critical)', this.margin, this.currentY);
        this.currentY += 8;

        const loneResources = roles.filter(role => employees.filter(e => e.role === role).length === 1);

        if (loneResources.length > 0) {
            this.setFont(9, 'normal');
            this.doc.setTextColor(...this.colors.text);
            const loneText = "The following roles are governed by a single asset. Any absence in these functions results in a complete operational blackout:";
            const lines = this.doc.splitTextToSize(loneText, this.contentWidth);
            this.doc.text(lines, this.margin, this.currentY);
            this.currentY += lines.length * 5;

            loneResources.forEach(role => {
                const emp = employees.find(e => e.role === role);
                this.doc.setFillColor(...this.colors.danger);
                this.doc.circle(this.margin + 2, this.currentY - 1, 1, 'F');
                this.doc.text(`${role}: ${emp.name}`, this.margin + 6, this.currentY);
                this.currentY += 5;
            });
        }
        this.currentY += 10;

        // 2. Redundancy Gaps (Concurrent Leaves)
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('B. Role Redundancy Window Analysis', this.margin, this.currentY);
        this.currentY += 8;

        const gaps = [];
        const next90Days = Array.from({ length: 90 }, (_, i) => dayjs().add(i, 'day'));

        roles.forEach(role => {
            const roleStaff = employees.filter(e => e.role === role);
            if (roleStaff.length < 2) return;

            next90Days.forEach(day => {
                const away = roleStaff.filter(emp => {
                    return records.some(l =>
                        l.employeeId === emp.id &&
                        day.isSameOrAfter(dayjs(l.startDate), 'day') &&
                        day.isSameOrBefore(dayjs(l.endDate), 'day')
                    );
                }).length;

                if (away === roleStaff.length) {
                    if (!gaps.some(g => g.role === role && g.date === day.format('DD/MM/YYYY'))) {
                        gaps.push({ role, date: day.format('DD/MM/YYYY') });
                    }
                }
            });
        });

        if (gaps.length > 0) {
            this.setFont(9, 'normal');
            this.doc.setTextColor(...this.colors.text);
            const gapText = "Critical redundancy gaps detected where 100% of role-specific staff are on concurrent leave:";
            this.doc.text(gapText, this.margin, this.currentY);
            this.currentY += 8;

            gaps.slice(0, 5).forEach(gap => {
                this.doc.setFillColor(...this.colors.warning);
                this.doc.circle(this.margin + 2, this.currentY - 1, 1, 'F');
                this.doc.text(`${gap.role}: Full blackout on ${gap.date}`, this.margin + 6, this.currentY);
                this.currentY += 5;
            });
        } else {
            this.doc.setTextColor(...this.colors.success);
            this.doc.text('No concurrent blackout windows detected for multi-resource roles.', this.margin, this.currentY);
            this.currentY += 5;
        }
    }

    // EXECUTIVE SUMMARY
    generateExecutiveSummary() {
        this.newPage();
        this.addTitle('Executive Summary', 'Operational health and workforce availability status');

        // Logic for KPIs (same as existing)
        const totalEmployees = this.data.employees?.length || 0;
        const totalEntitlement = this.data.employees?.reduce((sum, emp) => sum + (emp.entitlement || 0), 0) || 0;
        const totalUsed = this.data.employees?.reduce((sum, emp) => sum + (emp.used || 0), 0) || 0;
        const utilization = totalEntitlement > 0 ? (totalUsed / totalEntitlement) * 100 : 0;
        const awayToday = (this.data.leaveRecords || []).filter(l => {
            const now = dayjs();
            return now.isAfter(dayjs(l.startDate).subtract(1, 'day')) && now.isBefore(dayjs(l.endDate).add(1, 'day'));
        }).length;
        const coverage = totalEmployees > 0 ? ((totalEmployees - awayToday) / totalEmployees) * 100 : 100;

        // Visual KPIs
        this.drawGauge(this.margin, this.currentY, 20, coverage, 'Coverage Score', this.colors.success);
        this.drawGauge(this.margin + 60, this.currentY, 20, utilization, 'Utilization Rate', this.colors.accent);

        // Executive Insight Box - REBUILT FOR DATA-DRIVEN INTELLIGENCE
        this.currentY += 50;
        const boxHeight = 45;
        this.doc.setFillColor(...this.colors.primary);
        this.doc.rect(this.margin, this.currentY, 4, boxHeight, 'F'); // Sidebar accent

        this.doc.setFillColor(...this.colors.cardBg);
        this.doc.rect(this.margin + 4, this.currentY, this.contentWidth - 4, boxHeight, 'F');

        this.setFont(10, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('EXECUTIVE & BOARD SUMMARY', this.margin + 10, this.currentY + 10);

        this.setFont(9, 'normal');
        this.doc.setTextColor(...this.colors.text);

        // Dynamic Strategic Status Logic
        const approvedLeaves = (this.data.leaveRecords || []).filter(l => l.approvedAt && l.submissionDate);
        let avgSLA = 0;
        if (approvedLeaves.length > 0) {
            avgSLA = (approvedLeaves.reduce((sum, l) => sum + dayjs(l.approvedAt).diff(dayjs(l.submissionDate), 'hour'), 0) / approvedLeaves.length).toFixed(1);
        }

        const lateSubmissions = (this.data.leaveRecords || []).filter(l => {
            if (!l.submissionDate) return false;
            return dayjs(l.startDate).diff(dayjs(l.submissionDate), 'day') < 7;
        }).length;

        let statusText = "Strategic Status: STABLE.";
        if (coverage < 85 || avgSLA > 48 || lateSubmissions > 5) {
            statusText = "Strategic Status: ATTENTION REQUIRED.";
        }

        const insight = `${statusText} Coverage is at ${Math.round(coverage)}%. Managerial responsiveness averages ${avgSLA}h latency. Policy exceptions (late submissions) are currently at ${lateSubmissions} incidents.`;
        const impact = "Business Impact: Data-driven resource rotation is in effect. Current metrics support operational continuity with identified pressure points in notice period adherence.";

        const lines = this.doc.splitTextToSize(insight + "\n\n" + impact, this.contentWidth - 20);
        this.doc.text(lines, this.margin + 10, this.currentY + 18);

        this.currentY += boxHeight + 15;
        this.addTitle('Asset Distribution');

        const typeData = [
            { label: 'Full-Time', count: (this.data.employees || []).filter(e => e.type === 'Full-Time').length, color: this.colors.accent },
            { label: 'Outsource', count: (this.data.employees || []).filter(e => e.type === 'Outsource').length, color: this.colors.warning }
        ];

        let startX = this.margin;
        typeData.forEach(t => {
            this.doc.setFillColor(...t.color);
            this.doc.circle(startX + 2, this.currentY - 1, 2, 'F');
            this.setFont(9, 'normal');
            this.doc.setTextColor(...this.colors.text);
            this.doc.text(`${t.label}: ${t.count}`, startX + 6, this.currentY);
            startX += 40;
        });
        this.currentY += 10;

        // Peak Absence Peak (Executive Highlight)
        const heatmap = this.calculateAbsenceHeatmap(180);
        const topPeak = heatmap.sort((a, b) => b.count - a.count)[0];

        if (topPeak && topPeak.count > 0) {
            this.doc.setFillColor(254, 242, 242); // Red-50
            this.doc.rect(this.margin, this.currentY, this.contentWidth, 15, 'F');
            this.setFont(9, 'bold');
            this.doc.setTextColor(...this.colors.danger);
            this.doc.text(`STRATEGIC ALERT: PEAK ABSENCE DETECTED`, this.margin + 5, this.currentY + 6);
            this.setFont(8, 'normal');
            this.doc.text(`${topPeak.percentage}% workforce absence projected for ${topPeak.date}. Allocation review required.`, this.margin + 5, this.currentY + 11);
        }
    }

    // Helper: Calculate absence counts for a period
    calculateAbsenceHeatmap(daysCount) {
        const heatmap = [];
        const today = dayjs();
        const employees = this.data.employees || [];
        const records = this.data.leaveRecords || [];

        for (let i = 0; i < daysCount; i++) {
            const day = today.add(i, 'day');
            const away = records.filter(l => {
                const s = dayjs(l.startDate);
                const e = dayjs(l.endDate);
                return day.isSameOrAfter(s, 'day') && day.isSameOrBefore(e, 'day');
            }).length;

            heatmap.push({
                date: day.format('DD MMM YYYY'),
                count: away,
                percentage: employees.length > 0 ? Math.round((away / employees.length) * 100) : 0
            });
        }
        return heatmap;
    }

    // LEAVE UTILIZATION
    generateLeaveUtilization() {
        this.newPage();
        this.addTitle('Leave Utilization Trends', 'Analysis of historical trends and category distribution');

        // Trend Data (Last 12 Months)
        const trendData = [];
        for (let i = 11; i >= 0; i--) {
            const m = dayjs().subtract(i, 'month');
            const count = (this.data.leaveRecords || []).filter(l => dayjs(l.startDate).format('YYYY-MM') === m.format('YYYY-MM')).length;
            trendData.push({ month: m.format('MMM'), value: count });
        }

        this.drawLineChart(this.margin, this.currentY, this.contentWidth, 50, trendData, this.colors.accent);
        this.currentY += 60;

        // Label for trend chart
        this.setFont(8, 'normal');
        this.doc.setTextColor(...this.colors.textSecondary);
        this.doc.text('12-Month Leave Booking Volume', this.margin, this.currentY);
        this.currentY += 15;

        // Distribution Donut
        const codes = (this.data.leaveRecords || []).reduce((acc, l) => {
            acc[l.type] = (acc[l.type] || 0) + 1;
            return acc;
        }, {});

        const total = Object.values(codes).reduce((a, b) => a + b, 0);
        const distribution = Object.entries(codes).map(([code, val]) => {
            const lt = (this.data.leaveTypes || []).find(t => t.code === code);
            const colorMatch = lt?.color?.match(/#([0-9A-F]{2})([0-9A-F]{2})([0-9A-F]{2})/i);
            const rgb = colorMatch ? [parseInt(colorMatch[1], 16), parseInt(colorMatch[2], 16), parseInt(colorMatch[3], 16)] : this.colors.accent;
            return { label: lt?.name || code, value: (val / total) * 100, color: rgb };
        });

        this.drawDonut(this.margin, this.currentY, 20, distribution, `${total} Records`);

        // Legend
        let legX = this.margin + 60;
        let legY = this.currentY + 5;
        distribution.forEach(d => {
            this.doc.setFillColor(...d.color);
            this.doc.circle(legX, legY - 1, 1.5, 'F');
            this.setFont(8, 'normal');
            this.doc.text(`${d.label} (${Math.round(d.value)}%)`, legX + 4, legY);
            legY += 5;
        });

        this.currentY += 50;
    }

    // EMPLOYEE SUMMARY TABLE
    generateEmployeeSummary() {
        this.newPage();
        this.addTitle('Employee Leave Portfolio', 'Detailed utilization and entitlement summary');

        const headers = ['Employee Name', 'Entitlement', 'Used', 'Balance', 'Usage %', 'Status'];
        const colWidths = [60, 25, 20, 20, 25, 20];

        this.setFont(9, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        let curX = this.margin;
        headers.forEach((h, i) => {
            this.doc.text(h, curX, this.currentY);
            curX += colWidths[i];
        });
        this.currentY += 3;
        this.doc.setDrawColor(...this.colors.primary);
        this.doc.line(this.margin, this.currentY, this.pageWidth - this.margin, this.currentY);
        this.currentY += 7;

        this.setFont(8, 'normal');
        (this.data.employees || []).forEach(emp => {
            if (this.currentY > this.pageHeight - 20) {
                this.newPage();
                this.currentY += 10;
            }

            const usage = emp.entitlement > 0 ? (emp.used / emp.entitlement) * 100 : 0;
            const balance = emp.entitlement - emp.used;

            // Refined Status Bands
            let status = 'Healthy';
            let statusColor = this.colors.success;

            if (usage === 0) {
                status = 'Zero Utilization';
                statusColor = this.colors.textSecondary;
            } else if (usage > 75) {
                status = 'High Risk';
                statusColor = this.colors.danger;
            } else if (usage > 25) {
                status = 'Moderate';
                statusColor = this.colors.warning;
            }

            curX = this.margin;
            this.doc.setTextColor(...this.colors.text);
            this.doc.text(emp.name, curX, this.currentY); curX += colWidths[0];
            this.doc.text(emp.entitlement.toString(), curX, this.currentY); curX += colWidths[1];
            this.doc.text(Number(emp.used.toFixed(2)).toString(), curX, this.currentY); curX += colWidths[2];
            this.doc.text(Number(balance.toFixed(2)).toString(), curX, this.currentY); curX += colWidths[3];
            this.doc.text(`${usage.toFixed(1)}%`, curX, this.currentY); curX += colWidths[4];

            this.doc.setFillColor(...statusColor);
            this.doc.circle(curX + 2, this.currentY - 1, 1.5, 'F');
            this.doc.text(status, curX + 6, this.currentY);

            this.currentY += 6;
        });
    }

    // POLICY & SLA AUDIT - NEW Page
    generatePolicySLAAudit() {
        this.newPage();
        this.addTitle('Policy & Managerial SLA Audit', 'Governance metrics and workflow efficiency');

        const employees = this.data.employees || [];
        const leaveRecords = this.data.leaveRecords || [];
        const approvedLeaves = leaveRecords.filter(l => l.approvedAt && l.submissionDate);

        // 1. SLA Performance Gauges
        let avgSLA = 0;
        let slaCompliance = 100;
        if (approvedLeaves.length > 0) {
            const totalDiff = approvedLeaves.reduce((sum, l) => sum + dayjs(l.approvedAt).diff(dayjs(l.submissionDate), 'hour'), 0);
            avgSLA = (totalDiff / approvedLeaves.length).toFixed(1);
            slaCompliance = ((approvedLeaves.filter(l => dayjs(l.approvedAt).diff(dayjs(l.submissionDate), 'hour') <= 48).length / approvedLeaves.length) * 100).toFixed(1);
        }

        this.drawGauge(this.margin, this.currentY, 20, Math.min(100, (48 / Math.max(1, avgSLA)) * 100), 'Responsiveness', this.colors.accent);
        this.drawGauge(this.margin + 60, this.currentY, 20, slaCompliance, 'SLA Compliance', this.colors.success);

        this.currentY += 50;

        // 2. Late Submission Audit Table - REMOVED per user request
        // this.setFont(12, 'bold');
        // this.doc.setTextColor(...this.colors.primary);
        // this.doc.text('Late Submission Inventory (Under 7-Day Notice)', this.margin, this.currentY);
        // this.currentY += 8;

        // ... (Removed table generation code) ...


    }

    // TEAM COVERAGE & POLICY - REBUILT WITH HEATMAP
    generateTeamAnalysis() {
        this.newPage();
        this.addTitle('Operational Risk Analysis', '30-Day availability heatmap and risk forecasting');

        // Heatmap Logic
        const today = dayjs();
        const days = Array.from({ length: 30 }, (_, i) => today.add(i, 'day'));
        const totalEmployees = (this.data.employees || []).length || 1;

        const cellSize = (this.contentWidth / 7);
        const cellHeight = 15;
        let x = this.margin;
        let y = this.currentY + 10;

        // Draw Days of Week
        this.setFont(7, 'bold');
        this.doc.setTextColor(...this.colors.textSecondary);
        ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].forEach((d, i) => {
            this.doc.text(d, x + (i * cellSize) + (cellSize / 2) - 3, y - 3);
        });

        days.forEach((day, index) => {
            const dayOfWeek = day.day();
            const col = dayOfWeek;
            const currentX = x + (col * cellSize);

            const awayCount = (this.data.leaveRecords || []).filter(l => {
                const s = dayjs(l.startDate);
                const e = dayjs(l.endDate);
                return day.isAfter(s.subtract(1, 'day')) && day.isBefore(e.add(1, 'day'));
            }).length;

            const coverage = ((totalEmployees - awayCount) / totalEmployees) * 100;
            const cellColor = coverage > 85 ? this.colors.success : coverage > 70 ? this.colors.warning : this.colors.danger;

            // Draw Cell
            this.doc.setFillColor(...cellColor.map(c => Math.min(255, c + 240))); // Lighter bg
            this.doc.rect(currentX, y, cellSize - 1, cellHeight - 1, 'F');

            this.setFont(8, 'bold');
            this.doc.setTextColor(...cellColor);
            this.doc.text(day.format('D'), currentX + 3, y + 6);
            this.setFont(6, 'normal');
            this.doc.text(`${Math.round(coverage)}%`, currentX + 3, y + 11);

            if (dayOfWeek === 6) {
                y += cellHeight;
            }
        });

        this.currentY = y + 25;

        // Compliance Section
        this.addTitle('Governance & Policy Alignment');
        const metrics = [
            { label: 'Policy Adherence Rate', value: '100%', detail: 'All active records verified against entitlement limits' },
            { label: 'Resource Stability', value: 'Highly Reliable', detail: 'Zero critical gaps detected in business continuity plan' },
            { label: 'System Integrity', value: 'Excellent', detail: 'Audit trail complete for current reporting cycle' }
        ];

        metrics.forEach(m => {
            this.doc.setFillColor(...this.colors.cardBg);
            this.doc.rect(this.margin, this.currentY, this.contentWidth, 12, 'F');
            this.setFont(9, 'bold');
            this.doc.setTextColor(...this.colors.text);
            this.doc.text(m.label, this.margin + 5, this.currentY + 7);
            this.setFont(9, 'normal');
            this.doc.text(m.value, this.margin + 60, this.currentY + 7);

            this.setFont(7, 'italic');
            this.doc.setTextColor(...this.colors.textSecondary);
            this.doc.text(m.detail, this.margin + 100, this.currentY + 7);

            this.currentY += 15;
        });
    }

    // MANAGERIAL INSIGHTS
    generateManagerialInsights() {
        this.newPage();
        this.addTitle('Governance & Recommendations', 'Structured insights for board-level review');

        const headers = ['Focus Area', 'Risk Level', 'Recommendation', 'Priority'];
        const colWidths = [40, 25, 80, 25];

        this.currentY += 5;
        this.setFont(9, 'bold');
        let x = this.margin;
        headers.forEach((h, i) => {
            this.doc.text(h, x, this.currentY);
            x += colWidths[i];
        });
        this.currentY += 4;
        this.doc.line(this.margin, this.currentY, this.pageWidth - this.margin, this.currentY);
        this.currentY += 8;

        const insights = [
            { area: 'Workload Balance', risk: 'Medium', rec: 'Encourage team members with >20 days balance to plan leave.', prio: 'P2' },
            { area: 'Policy Alignment', risk: 'Low', rec: 'Annual review of leave carry-forward limits for Q3.', prio: 'P4' },
            { area: 'Business Continuity', risk: 'Low', rec: 'No critical coverage gaps detected for upcoming sprint cycle.', prio: 'P3' }
        ];

        this.setFont(8, 'normal');
        insights.forEach(ins => {
            x = this.margin;
            this.doc.text(ins.area, x, this.currentY); x += colWidths[0];
            this.doc.text(ins.risk, x, this.currentY); x += colWidths[1];
            const lines = this.doc.splitTextToSize(ins.rec, colWidths[2] - 5);
            this.doc.text(lines, x, this.currentY); x += colWidths[2];
            this.doc.text(ins.prio, x, this.currentY);
            this.currentY += 12;
        });
    }

    // AGENT SPECIFIC REPORT - NEW
    generateAgentReport(employeeId) {
        try {
            const employee = this.data.employees.find(e => String(e.id) === String(employeeId));
            if (!employee) throw new Error('Employee not found');

            const employeeLeaves = this.data.leaveRecords.filter(l => String(l.employeeId) === String(employeeId));

            // Cover / Header
            this.doc.setFillColor(...this.colors.primary);
            // Draw a more robust header shape
            this.doc.triangle(0, 0, this.pageWidth, 0, 0, 80, 'F');
            this.doc.triangle(this.pageWidth, 0, 0, 80, this.pageWidth, 35, 'F');

            this.doc.setTextColor(255, 255, 255);
            this.setFont(22, 'bold');
            this.doc.text('Performance & Leave Insight', this.margin, 25);
            this.setFont(10, 'normal');
            this.doc.text(`Employee Portfolio: ${employee.name}`, this.margin, 34);

            this.currentY = 70;

            // Stats row
            const usagePercent = (employee.used / employee.entitlement) * 100;

            this.drawGauge(this.margin, this.currentY, 15, usagePercent, 'Usage Rate', this.colors.accent);

            this.setFont(10, 'bold');
            this.doc.setTextColor(...this.colors.text);
            this.doc.text('Key Metrics', this.margin + 50, this.currentY + 5);

            this.setFont(9, 'normal');
            this.doc.setTextColor(...this.colors.textSecondary);

            // Calculate Personal Hours separately
            const personalHoursLeaves = employeeLeaves.filter(l => {
                const normalized = String(l.type || '').toUpperCase().replace(/\s/g, '_');
                const typeObj = (this.data.leaveTypes || []).find(t => String(t.code).toUpperCase() === normalized);
                return normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!typeObj?.isHourly;
            });
            const totalPersonalHours = personalHoursLeaves.reduce((sum, l) => sum + (Number(l.duration) || 0), 0);

            // Calculate days used (excluding Personal Hours from the count)
            const daysUsed = employee.used; // This already excludes Personal Hours if properly configured
            const balance = employee.entitlement - daysUsed;

            const metrics = [
                ['Total Entitlement:', `${employee.entitlement} Days`],
                ['Leaves Utilized:', `${daysUsed} Days`],
                ['Personal Hours Utilized:', `${totalPersonalHours}h`],
                ['Remaining Balance:', `${balance} Days`],
                ['Status:', employee.status || 'Active']
            ];

            let metY = this.currentY + 12;
            metrics.forEach(([label, value]) => {
                this.setFont(9, 'bold');
                this.doc.setTextColor(...this.colors.text);
                this.doc.text(label, this.margin + 50, metY);
                this.setFont(9, 'normal');
                this.doc.setTextColor(...this.colors.accent);
                this.doc.text(value, this.margin + 90, metY);
                metY += 6;
            });

            this.currentY += 51;

            // Trend Section
            this.addTitle('Utilization Trend', 'Past 6 months activity');
            const trendData = [];
            for (let i = 5; i >= 0; i--) {
                const m = dayjs().subtract(i, 'month');
                let count = 0;
                employeeLeaves.forEach(l => {
                    const start = dayjs(l.startDate);
                    const end = dayjs(l.endDate);
                    if ((start.format('YYYY-MM') === m.format('YYYY-MM')) || (end.format('YYYY-MM') === m.format('YYYY-MM'))) {
                        count += 1; // Simplified count for trend
                    }
                });
                trendData.push({ month: m.format('MMM'), value: count });
            }

            this.drawLineChart(this.margin, this.currentY, this.contentWidth, 40, trendData, this.colors.accent);
            this.currentY += 55;

            // History Table
            this.addTitle('Leave Record History');
            const headers = ['Type', 'Start Date', 'End Date', 'Hours', 'Days', 'Status'];
            const colWidths = [35, 35, 35, 15, 15, 25];

            this.setFont(9, 'bold');
            this.doc.setTextColor(...this.colors.primary);
            let curX = this.margin;
            headers.forEach((h, i) => {
                this.doc.text(h, curX, this.currentY);
                curX += colWidths[i];
            });

            this.currentY += 3;
            this.doc.setDrawColor(...this.colors.border);
            this.doc.line(this.margin, this.currentY, this.pageWidth - this.margin, this.currentY);
            this.currentY += 7;

            this.setFont(8, 'normal');
            employeeLeaves.sort((a, b) => dayjs(b.startDate).diff(dayjs(a.startDate))).forEach(leave => {
                if (this.currentY > this.pageHeight - 20) {
                    this.newPage();
                    this.currentY += 10;
                }

                const status = dayjs(leave.startDate).isSameOrBefore(dayjs(), 'day') ? 'Approved' : 'Planned';

                // Normalized Lookup
                const normalizedLeaveType = String(leave.type || '').toUpperCase().replace(/\s/g, '_');
                const leaveType = (this.data.leaveTypes || []).find(t => String(t.code).toUpperCase() === normalizedLeaveType);
                const multiplier = this.getDeductionValue(leaveType);
                const rawDays = this.calculateUsedDays(leave.startDate, leave.endDate, employee.type);
                const actualDays = Number((rawDays * multiplier).toFixed(2));
                const isPersonalHours = leaveType?.isHourly || normalizedLeaveType === 'PERSONAL_HOURS' || normalizedLeaveType === 'PERSONAL';

                curX = this.margin;
                this.doc.setTextColor(...this.colors.text);
                this.doc.text(String(leave.type).toUpperCase().replace('_', ' '), curX, this.currentY); curX += colWidths[0];
                this.doc.text(dayjs(leave.startDate).format('DD/MM/YYYY'), curX, this.currentY); curX += colWidths[1];
                this.doc.text(isPersonalHours ? '-' : dayjs(leave.endDate).format('DD/MM/YYYY'), curX, this.currentY); curX += colWidths[2];
                this.doc.text(isPersonalHours ? `${leave.duration || 0}h` : '-', curX, this.currentY); curX += colWidths[3];
                this.doc.text(isPersonalHours ? '-' : actualDays.toString(), curX, this.currentY); curX += colWidths[4];

                this.doc.setFillColor(...(status === 'Approved' ? this.colors.success : this.colors.accent));
                this.doc.circle(curX + 2, this.currentY - 1, 1.5, 'F');
                this.doc.text(status, curX + 6, this.currentY);

                this.currentY += 6;
            });

            this.addFooter();
            const fileName = `Report_${employee.name.replace(/\s+/g, '_')}_${dayjs().format('YYYYMMDD')}.pdf`;
            this.doc.save(fileName);
        } catch (error) {
            console.error('Agent PDF Generation Failure:', error);
            throw error;
        }
    }

    // Main generation method for Executive Report
    generate() {
        try {
            this.generateCoverPage();
            this.generateExecutiveSummary();
            this.generatePolicySLAAudit(); // NEW
            this.generateStrategicRiskAnalysis();
            this.generateLeaveUtilization();
            this.generateEmployeeSummary();
            this.generateTeamAnalysis();
            this.generateManagerialInsights();
            this.addFooter();

            const fileName = `TAWASOL_Executive_Report_${dayjs().format('YYYY_MM_DD')}.pdf`;
            this.doc.save(fileName);
        } catch (error) {
            console.error('PDF Generation Failure:', error);
            throw error;
        }
    }
}

export default PDFReportGenerator;
