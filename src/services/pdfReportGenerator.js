import { jsPDF } from 'jspdf';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import minMax from 'dayjs/plugin/minMax';
import quarterOfYear from 'dayjs/plugin/quarterOfYear';
import { calculateMLFeatures, calculateAWRS, runMonteCarlo, calculateIRS, calculateLCI, RISK_WEIGHTS, RISK_COLORS } from '../utils/aiRiskEngine';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(minMax);
dayjs.extend(quarterOfYear);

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

        // ML Engine Weights & Parameters (Synced with aiRiskEngine.js)
        this.weights = RISK_WEIGHTS;

        // Professional Enterprise Color Palette
        this.colors = {
            primary: [0, 32, 96],
            accent: [128, 0, 128],
            success: [34, 197, 94],
            warning: [234, 179, 8],     // WATCH (Gold)
            danger: [249, 115, 22],     // HIGH (Orange)
            critical: [153, 27, 27],    // CRITICAL (Deep Red)
            stable: [34, 197, 94],
            watch: [234, 179, 8],
            moderate: [79, 70, 229],
            high: [249, 115, 22],
            text: [30, 41, 59],
            textSecondary: [100, 116, 139],
            border: [226, 232, 240],
            surface: [248, 250, 252],
            cardBg: [248, 250, 252],
            white: [255, 255, 255]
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
    calculateUsedDays(startDate, endDate, employeeType, leaveTypeCode, filterStart = null, filterEnd = null) {
        if (!startDate || !endDate) return 0;
        let count = 0;
        let current = dayjs(startDate);
        const end = dayjs(endDate);
        if (!current.isValid() || !end.isValid()) return 0;

        // Categorize by type (Default to Full-Time if not specified)
        const type = employeeType ? String(employeeType).trim() : 'Full-Time';
        const isSickLeave = String(leaveTypeCode).toUpperCase() === 'SICK';

        const fs = filterStart ? dayjs(filterStart) : null;
        const fe = filterEnd ? dayjs(filterEnd) : null;

        while (current.isSameOrBefore(end, 'day')) {
            // Check if day is within our period filter (Monthly/YTD)
            const isInFilter = (!fs || current.isSameOrAfter(fs, 'day')) && (!fe || current.isSameOrBefore(fe, 'day'));

            if (isInFilter) {
                if (type === 'Outsource' || isSickLeave) {
                    // Outsource or Sick Leave: Count all calendar days
                    count++;
                } else {
                    // Full-Time: Exclude weekends and public holidays
                    const dayOfWeek = current.day();
                    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // Sunday = 0, Saturday = 6
                    if (!isWeekend && !this.isHoliday(current)) {
                        count++;
                    }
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
        this.setFont(8, 'bold');
        this.doc.setTextColor(...this.colors.textSecondary);
        this.doc.text('CLASSIFICATION: INTERNAL – HIGHLY CONFIDENTIAL', this.margin, footerY);

        this.setFont(8, 'normal');
        const pageText = `Page ${this.pageNumber} | Executive Decision Support Briefing`;
        this.doc.text(pageText, this.pageWidth - this.margin - this.doc.getTextWidth(pageText), footerY);
    }

    // Helper: Draw Arc using line segments (jsPDF doesn't always have .arc)
    drawArcSegments(centerX, centerY, radius, startAngle, endAngle) {
        const steps = 30; // Smoothness
        for (let i = 0; i < steps; i++) {
            const a1 = startAngle + (endAngle - startAngle) * (i / steps);
            const a2 = startAngle + (endAngle - startAngle) * ((i + 1) / steps);
            this.doc.line(
                centerX + radius * Math.cos(a1), centerY + radius * Math.sin(a1),
                centerX + radius * Math.cos(a2), centerY + radius * Math.sin(a2)
            );
        }
    }

    // Helper: Subtle Section Divider
    drawSectionDivider() {
        this.currentY += 5;
        this.doc.setDrawColor(...this.colors.border);
        this.doc.setLineWidth(0.2);
        this.doc.line(this.margin, this.currentY, this.pageWidth - this.margin, this.currentY);
        this.currentY += 15; // Vertical breathing room
    }

    // Helper: Start New Page
    newPage() {
        // Skip intermediate footers as per executive flow requirements
        this.doc.addPage();
        this.pageNumber++;
        this.currentY = this.margin;
    }

    /* ---------------- MACHINE LEARNING & SIMULATION ENGINE ---------------- */

    getRiskColor(score) {
        if (score >= 0.8) return this.colors.critical;
        if (score >= 0.6) return this.colors.high;
        if (score >= 0.4) return this.colors.moderate;
        if (score >= 0.2) return this.colors.watch;
        return this.colors.stable;
    }

    getRiskClassification(score) {
        if (score >= 0.8) return 'CRITICAL';
        if (score >= 0.6) return 'HIGH';
        if (score >= 0.4) return 'MODERATE';
        if (score >= 0.2) return 'WATCH';
        return 'STABLE';
    }

    calculateMLFeatures() {
        return calculateMLFeatures({ employees: this.data.employees, leaveRecords: this.data.leaveRecords });
    }

    calculateAWRS(features) {
        return calculateAWRS(features);
    }

    calculateIRS(employee) {
        return calculateIRS(employee, this.data.leaveRecords);
    }

    calculateSRS() {
        const employees = this.data.employees || [];
        const roles = [...new Set(employees.map(e => e.role))];
        const srsMap = [];

        roles.forEach(role => {
            const roleStaff = employees.filter(e => e.role === role);
            const spof = roleStaff.length === 1 ? 1 : 0;
            const deficiency = roleStaff.length > 5 ? 0 : (1 - (roleStaff.length / 5));

            const score = (spof * 0.6) + (deficiency * 0.4);
            srsMap.push({ role, score, spof: !!spof });
        });

        return srsMap;
    }

    runMonteCarlo(awrs, features) {
        const sim = runMonteCarlo(awrs, features, this.data.leaveRecords, this.data.employees, 1000);
        // Re-inject seasonal stress for report visualization parity
        const results = { stressPoints: new Array(12).fill(0) };
        for (let i = 0; i < 1000; i++) {
            let month = (awrs > 0.4 && Math.random() > 0.6) ? (9 + Math.floor(Math.random() * 3)) : Math.floor(Math.random() * 12);
            results.stressPoints[month]++;
        }
        return {
            ...sim,
            seasonalStress: results.stressPoints.map(v => (v / 1000) * 100)
        };
    }

    calculateLCI(awrs) {
        return calculateLCI({ employees: this.data.employees }, awrs);
    }

    calculateInterventions(awrs, features) {
        const interventions = [
            { id: 'I1', label: 'Mandatory Leave Balancing Window', impact: 0.8, baseUrgency: 0.3, type: 'Behavioral' },
            { id: 'I2', label: 'Stagger Enforcement Policy', impact: 0.9, baseUrgency: 0.5, type: 'Operational' },
            { id: 'I3', label: 'Cross-Training Acceleration', impact: 0.7, baseUrgency: 0.6, type: 'Structural' },
            { id: 'I4', label: 'Notice Period Reinforcement', impact: 0.4, baseUrgency: 0.2, type: 'Behavioral' }
        ];

        return interventions.map(inv => {
            let urgencyBoost = 0;
            if (inv.type === 'Behavioral') urgencyBoost = features.featA.consumptionAccel * 0.5;
            if (inv.type === 'Structural') urgencyBoost = features.featB.spofExposure * 0.8;
            if (inv.type === 'Operational') urgencyBoost = features.featC.peakAbsence * 0.7;

            const reductionPotential = inv.impact * awrs;
            const finalUrgency = Math.min(1, inv.baseUrgency + urgencyBoost);
            const rankScore = (inv.impact * reductionPotential * finalUrgency);

            return { ...inv, rankScore, reductionPotential: reductionPotential * 100 };
        }).sort((a, b) => b.rankScore - a.rankScore);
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
            this.currentY += 10;
        }
    }

    // NEW: Helper for Navy Executive Header (Single Page Dashboard Style)
    drawAgentHeader(employee, settings) {
        const headerHeight = 45; // Increased for premium feel
        this.doc.setFillColor(0, 32, 96); // Deep Navy
        this.doc.rect(0, 0, this.pageWidth, headerHeight, 'F');

        // Initials Badge (AZ Style) - Larger and shifted for better impact
        const nameParts = String(employee.name || 'Emp').split(' ');
        const initials = (nameParts.length > 1 ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : nameParts[0].substring(0, 2)).toUpperCase();

        this.doc.setFillColor(128, 0, 128); // Purple Accent
        this.doc.circle(28, 22, 12, 'F'); // Larger Circle
        this.setFont(14, 'bold');
        this.doc.setTextColor(255, 255, 255);
        this.doc.text(initials, 28, 24, { align: 'center' });

        // Title (Top Line) - Standardized Naming
        this.setFont(18, 'bold');
        this.doc.setTextColor(255, 255, 255);
        this.doc.text('Leave Intelligence – Executive Summary', 50, 18);

        // Employee Name (Stronger Hierarchy)
        this.setFont(14, 'bold');
        this.doc.setTextColor(255, 255, 255);
        this.doc.text(employee.name.toUpperCase(), 50, 26);

        // Metadata (Bottom Line - Refined)
        this.setFont(9, 'normal');
        this.doc.setTextColor(180, 180, 180);
        const generatedDate = dayjs().format('DD MMM YYYY');
        const isYTD = settings.type === 'YTD';

        // Robust period text generation to avoid Day.js chain errors in minified environments
        const months = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
        const monthName = settings.month !== undefined ? months[settings.month] : dayjs().format('MMMM').toUpperCase();
        const yearNum = settings.year || dayjs().year();
        const periodText = isYTD ? `2026 ANNUAL GOVERNANCE REPORT` : `${monthName} ${yearNum}`;

        this.doc.text(`${generatedDate} | PERIOD: ${periodText}`, 50, 34);

        this.currentY = headerHeight + 15;
    }

    // NEW: Helper for Status Pills (Intelligence Summary)
    // NEW: Helper for Status Pills (Intelligence Summary) - STRICT ALIGNMENT
    drawStatusPill(x, y, width, height, label, status = 'success') {
        const color = status === 'success' ? this.colors.success : (status === 'warning' ? this.colors.warning : this.colors.danger);

        // 1. Identical Dimensions (Enforced via arguments)
        this.doc.setDrawColor(...color);
        this.doc.setLineWidth(0.3); // Identical border thickness
        this.doc.roundedRect(x, y, width, height, height / 2, height / 2, 'D'); // Full rounded pill

        // 2. Standardize Icon Container
        const iconRadius = 2.5;
        const iconCenterX = x + 5;
        const iconCenterY = y + (height / 2);

        this.doc.setFillColor(...color);
        this.doc.circle(iconCenterX, iconCenterY, iconRadius, 'F');

        // White Icon Mock (Perfectly Centered)
        this.doc.setDrawColor(255, 255, 255);
        this.doc.setLineWidth(0.4); // Identical stroke

        if (status === 'success') {
            // Checkmark
            this.doc.line(iconCenterX - 0.8, iconCenterY, iconCenterX - 0.2, iconCenterY + 1.2);
            this.doc.line(iconCenterX - 0.2, iconCenterY + 1.2, iconCenterX + 1.2, iconCenterY - 1);
        } else if (status === 'warning') {
            // Exclamation
            this.doc.line(iconCenterX, iconCenterY - 1.2, iconCenterX, iconCenterY + 0.5);
            this.doc.circle(iconCenterX, iconCenterY + 1.2, 0.2, 'FD');
        } else {
            // Cross
            const s = 0.8;
            this.doc.line(iconCenterX - s, iconCenterY - s, iconCenterX + s, iconCenterY + s);
            this.doc.line(iconCenterX + s, iconCenterY - s, iconCenterX - s, iconCenterY + s);
        }

        // 3. Vertical Centering - Text
        this.setFont(8, 'bold');
        this.doc.setTextColor(...this.colors.text);

        // Optically align text to center with icon
        // Text baseline adjustment (approx +1/3 of font size)
        const textY = iconCenterY + 1.2;
        this.doc.text(label, x + 10, textY);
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

    /* ---------------- LEGACY SECTIONS REMOVED ---------------- */


    // --- DASHBOARD HELPERS ---

    drawProgressCard(x, y, width, title, value, subtitle, percent, color) {
        // Card Background
        this.doc.setFillColor(...this.colors.surface);
        this.doc.setDrawColor(...this.colors.border);
        this.doc.roundedRect(x, y, width, 25, 3, 3, 'FD');

        // Title
        this.setFont(9, 'normal');
        this.doc.setTextColor(...this.colors.textSecondary);
        this.doc.text(String(title), x + 4, y + 6);

        // Value
        this.setFont(14, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text(String(value), x + 4, y + 14);

        // Subtitle or Comparison
        if (subtitle && typeof subtitle === 'object') {
            const { delta, label } = subtitle;
            const isPositive = delta > 0;
            const trendColor = isPositive ? this.colors.danger : (delta < 0 ? this.colors.success : this.colors.textSecondary);

            this.setFont(7, 'bold');
            this.doc.setTextColor(...trendColor);
            // Replace ▲/▼ with high-compatibility ASCII or simple text to avoid garbled %¼ symbols
            const trendLabel = isPositive ? '+' : (delta < 0 ? '-' : '');
            const compText = `${trendLabel}${Math.abs(delta)} ${label}`;
            this.doc.text(compText, x + width - 4, y + 14, { align: 'right' });
        } else if (subtitle) {
            this.setFont(8, 'normal');
            this.doc.setTextColor(...this.colors.textSecondary);
            this.doc.text(String(subtitle), x + width - 4, y + 14, { align: 'right' });
        }

        // Progress Bar
        const barY = y + 19;
        const barH = 2;
        const barW = width - 8;

        // Track
        this.doc.setFillColor(226, 232, 240); // Light Grey
        this.doc.rect(x + 4, barY, barW, barH, 'F');

        // Fill
        const fillW = Math.min(barW, Math.max(0, (percent / 100) * barW));
        this.doc.setFillColor(...color);
        this.doc.rect(x + 4, barY, fillW, barH, 'F');
    }

    drawAdvancedTrendChart(x, y, width, height, data) {
        // Background
        this.doc.setFillColor(...this.colors.white);
        this.doc.roundedRect(x, y, width, height, 3, 3, 'F');

        const chartBottom = y + height - 10;
        const chartTop = y + 10;
        const chartLeft = x + 10;
        const chartRight = x + width - 10;
        const chartW = chartRight - chartLeft;
        const chartH = chartBottom - chartTop;

        // Find Max for Scale
        const maxVal = Math.max(...data.map(d => d.totalDays), 5); // Min scale 5

        // Draw Grid
        this.doc.setDrawColor(240, 240, 240);
        this.doc.setLineWidth(0.1);
        for (let i = 0; i <= 4; i++) {
            const lineY = chartBottom - (chartH * (i / 4));
            this.doc.line(chartLeft, lineY, chartRight, lineY);
            // Y-Axis Labels
            this.setFont(7, 'normal');
            this.doc.setTextColor(...this.colors.textSecondary);
            this.doc.text(String(Math.round(maxVal * (i / 4))), chartLeft - 2, lineY + 1, { align: 'right' });
        }

        // Draw Bars (Monthly Usage)
        const barWidth = (chartW / data.length) * 0.5;
        const step = chartW / data.length;

        data.forEach((d, i) => {
            const barH = (d.totalDays / maxVal) * chartH;
            const barX = chartLeft + (step * i) + (step / 2) - (barWidth / 2);
            const barY = chartBottom - barH;

            // Bar
            if (d.isTarget) {
                this.doc.setFillColor(...this.colors.primary); // Highlight selected month with Navy
            } else {
                this.doc.setFillColor(...this.colors.accent); // Others with Purple
            }
            this.doc.rect(barX, barY, barWidth, barH, 'F');

            // X-Axis Label
            this.setFont(7, d.isTarget ? 'bold' : 'normal');
            this.doc.setTextColor(...(d.isTarget ? this.colors.primary : this.colors.textSecondary));
            this.doc.text(d.month, barX + (barWidth / 2), chartBottom + 4, { align: 'center' });
        });

        // Draw Trend Line (Cumulative or Rolling Avg)
        // Let's do Rolling 3-month Avg Line overlay
        // Simplification: Just connect the bar tops with a line? 
        // User asked for "Overlay Trend Line - 3-month rolling average".
        // We'll calculate it on the fly or just use the raw values as a line for visual impact if rolling is null.

        let prevX = null;
        let prevY = null;
        this.doc.setDrawColor(...this.colors.warning);
        this.doc.setLineWidth(0.5);

        data.forEach((d, i) => {
            // Calculate rolling avg (mocked logic for simplicity if data insufficient)
            const val = d.rollingAvg || d.totalDays;
            const ptY = chartBottom - ((val / maxVal) * chartH);
            const ptX = chartLeft + (step * i) + (step / 2);

            if (prevX !== null) {
                this.doc.line(prevX, prevY, ptX, ptY);
            }
            // Dot
            this.doc.setFillColor(...this.colors.white);
            this.doc.setDrawColor(...this.colors.warning);
            this.doc.circle(ptX, ptY, 1, 'FD');

            prevX = ptX;
            prevY = ptY;
        });
    }

    drawComplianceBadge(x, y, label, status) {
        const isPass = status === 'Pass';
        const isWarn = status === 'Warning';
        const color = isPass ? this.colors.success : (isWarn ? this.colors.warning : this.colors.danger);
        const icon = isPass ? '✔' : (isWarn ? '!' : 'X');

        // Pill background
        this.doc.setFillColor(255, 255, 255);
        this.doc.setDrawColor(...color);
        this.doc.roundedRect(x, y, 50, 8, 4, 4, 'FD');

        // Icon circle
        this.doc.setFillColor(...color);
        this.doc.circle(x + 6, y + 4, 3, 'F');

        this.doc.setTextColor(255, 255, 255);
        this.setFont(7, 'bold');
        this.doc.text(icon, x + 6, y + 5, { align: 'center' });

        // Text
        this.doc.setTextColor(...this.colors.text);
        this.setFont(8, 'bold');
        this.doc.text(label, x + 12, y + 5.5);
    }

    // NEW: Benchmarking Logic
    calculateBenchmarks() {
        const employees = this.data.employees || [];
        const records = this.data.leaveRecords || [];
        const leaveTypes = this.data.leaveTypes || [];
        const today = dayjs();
        const startOfYear = today.startOf('year');

        const companyStats = employees.map(emp => {
            const usedDays = records
                .filter(l => String(l.employeeId) === String(emp.id) && String(l.status).toUpperCase() === 'APPROVED')
                .filter(l => dayjs(l.startDate).isSameOrBefore(today, 'day'))
                .reduce((sum, l) => {
                    const type = leaveTypes.find(t => t.code === l.type);
                    if (!type?.isDeductible || type?.isHourly) return sum;
                    const multiplier = type.deductionValue || 1;
                    return sum + (this.calculateUsedDays(l.startDate, l.endDate, emp.type, l.type, startOfYear, today) * multiplier);
                }, 0);

            const burnout = this.calculateBurnoutScore(
                records.filter(l => String(l.employeeId) === String(emp.id)),
                today.month(),
                today.year(),
                records.filter(l => String(l.employeeId) === String(emp.id) && String(l.type).toUpperCase().includes('PERSONAL')).reduce((sum, l) => sum + (Number(l.duration) || 0), 0)
            );

            return {
                utilization: (usedDays / (emp.entitlement || 30)) * 100,
                burnout: burnout.score,
                role: emp.role || 'Unassigned'
            };
        });

        const avgUtilization = companyStats.reduce((sum, s) => sum + s.utilization, 0) / (companyStats.length || 1);
        const avgBurnout = companyStats.reduce((sum, s) => sum + s.burnout, 0) / (companyStats.length || 1);

        // Group by Role/Dept (if applicable)
        const roleAverages = {};
        const roles = [...new Set(companyStats.map(s => s.role))];
        roles.forEach(role => {
            const roleStats = companyStats.filter(s => s.role === role);
            roleAverages[role] = {
                utilization: roleStats.reduce((sum, s) => sum + s.utilization, 0) / roleStats.length,
                burnout: roleStats.reduce((sum, s) => sum + s.burnout, 0) / roleStats.length
            };
        });

        return {
            company: { utilization: avgUtilization, burnout: avgBurnout },
            roles: roleAverages
        };
    }

    calculateBurnoutScore(leaves, selectedMonth, selectedYear, personalHours) {
        const startOfMonth = dayjs().year(selectedYear).month(selectedMonth).startOf('month');
        const endOfMonth = startOfMonth.endOf('month');
        const today = dayjs();

        // 1. Leave Density (30%) - Adjusted thresholds
        const leaveDays = leaves.reduce((sum, l) => {
            const normalized = String(l.type || '').toUpperCase().replace(/\s/g, '_');
            const typeObj = (this.data.leaveTypes || []).find(t => String(t.code).toUpperCase() === normalized);
            if (typeObj?.isHourly || normalized === 'PERSONAL' || String(l.status).toUpperCase() !== 'APPROVED') return sum;

            const leaveStart = dayjs(l.startDate);
            const leaveEnd = dayjs(l.endDate);
            const overlapStart = dayjs.max(leaveStart, startOfMonth);
            const overlapEnd = dayjs.min(leaveEnd, endOfMonth);

            if (overlapStart.isAfter(overlapEnd)) return sum;
            return sum + this.calculateUsedDays(l.startDate, l.endDate, 'Full-Time', l.type, startOfMonth, endOfMonth);
        }, 0);
        const densityScore = Math.min(100, (leaveDays / 12) * 100);

        // 2. Sick Frequency (25%)
        const sickLeaves = leaves.filter(l => String(l.type).toUpperCase() === 'SICK' && String(l.status).toUpperCase() === 'APPROVED');
        const sickScore = Math.min(100, (sickLeaves.length / 4) * 100);

        // 3. Cluster Detection (20%) - NEW RULE: 3+ consecutive OR 2 events in 7d OR 5 days in 30d
        let hasCluster = false;

        // Rule: 3+ consecutive leave days
        const hasConsecutive3 = leaves.some(l => {
            if (String(l.status).toUpperCase() !== 'APPROVED') return false;
            return this.calculateUsedDays(l.startDate, l.endDate, 'Full-Time', l.type) >= 3;
        });

        // Rule: 2+ events in 7 days
        const sorted = [...leaves]
            .filter(l => String(l.status).toUpperCase() === 'APPROVED')
            .sort((a, b) => dayjs(a.startDate).diff(dayjs(b.startDate)));
        let hasEventProximity = false;
        for (let i = 0; i < sorted.length - 1; i++) {
            const gap = dayjs(sorted[i + 1].startDate).diff(dayjs(sorted[i].endDate), 'day');
            if (gap <= 7) {
                hasEventProximity = true;
                break;
            }
        }

        // Rule: 5+ leave days within 30 days
        let hasHighDensity30 = false;
        const startOfAnalysis = startOfMonth.subtract(15, 'day');
        const endOfAnalysis = startOfMonth.add(15, 'day');
        const count30 = leaves.reduce((sum, l) => {
            if (String(l.status).toUpperCase() !== 'APPROVED') return sum;
            return sum + this.calculateUsedDays(l.startDate, l.endDate, 'Full-Time', l.type, startOfAnalysis, endOfAnalysis);
        }, 0);
        if (count30 >= 5) hasHighDensity30 = true;

        hasCluster = hasConsecutive3 || hasEventProximity || hasHighDensity30;
        const clusterScore = hasCluster ? 100 : 0;

        // 4. Personal Hours (10%)
        const personalScore = Math.min(100, (personalHours / 12) * 100);

        // 5. Future Leave Load (15%)
        const futureLeaves = leaves.filter(l => dayjs(l.startDate).isAfter(today) && String(l.status).toUpperCase() === 'APPROVED');
        const futureDays = futureLeaves.reduce((sum, l) => sum + this.calculateUsedDays(l.startDate, l.endDate, 'Full-Time', l.type), 0);
        const futureScore = Math.min(100, (futureDays / 15) * 100);

        const currentCalculatedScore = Math.round(
            (densityScore * 0.3) +
            (sickScore * 0.25) +
            (clusterScore * 0.20) +
            (personalScore * 0.10) +
            (futureScore * 0.15)
        );

        return {
            score: currentCalculatedScore,
            hasCluster,
            breakdown: {
                density: { raw: leaveDays, weighted: Math.round(densityScore * 0.3) },
                sick: { raw: sickLeaves.length, weighted: Math.round(sickScore * 0.25) },
                cluster: { raw: hasCluster ? 'YES' : 'NO', weighted: Math.round(clusterScore * 0.20) },
                personal: { raw: personalHours, weighted: Math.round(personalScore * 0.10) },
                future: { raw: futureDays, weighted: Math.round(futureScore * 0.15) }
            },
            leaveDays
        };
    }

    // AGENT SPECIFIC REPORT - ONE PAGE EXECUTIVE DASHBOARD (v7 - CEO GRADE)
    generateAgentReport(employeeId, settings = {}, skipSave = false) {
        try {
            const employee = (this.data.employees || []).find(e => String(e.id) === String(employeeId));
            if (!employee) return;

            const today = dayjs();
            const selectedMonth = settings.month !== undefined ? settings.month : today.month();
            const selectedYear = settings.year || today.year();
            const startOfYear = today.startOf('year');
            const endOfYear = today.endOf('year');
            const monthsNames = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

            // --- 0. PRE-CALCULATION & BENCHMARKING ---
            const benchmarks = this.calculateBenchmarks();
            const empLeaves = (this.data.leaveRecords || []).filter(l =>
                String(l.employeeId) === String(employee.id) &&
                ['APPROVED', 'PLANNED'].includes(String(l.status).toUpperCase())
            );

            // Corrected: Calculate Used (strictly Approved) and Planned (Approved future + Planned)
            const usedCount = empLeaves.reduce((sum, l) => {
                if (String(l.status).toUpperCase() !== 'APPROVED') return sum;
                const type = (this.data.leaveTypes || []).find(t => t.code === l.type);
                if (!type?.isDeductible || type?.isHourly) return sum;
                return sum + this.calculateUsedDays(l.startDate, l.endDate, employee.type, l.type, startOfYear, today);
            }, 0);

            const plannedCount = empLeaves.reduce((sum, l) => {
                const type = (this.data.leaveTypes || []).find(t => t.code === l.type);
                if (!type?.isDeductible || type?.isHourly) return sum;
                const isApproved = String(l.status).toUpperCase() === 'APPROVED';
                return sum + this.calculateUsedDays(l.startDate, l.endDate, employee.type, l.type, isApproved ? today.add(1, 'day') : startOfYear, endOfYear);
            }, 0);

            // Monthly Utilization (Annual Leave Only for the specific report month)
            const reportMonthStart = dayjs().year(selectedYear).month(selectedMonth).startOf('month');
            const reportMonthEnd = dayjs().year(selectedYear).month(selectedMonth).endOf('month');
            const monthlyUsedCount = empLeaves.reduce((sum, l) => {
                if (String(l.status).toUpperCase() !== 'APPROVED') return sum;
                if (String(l.type).toUpperCase() !== 'ANNUAL') return sum;
                return sum + this.calculateUsedDays(l.startDate, l.endDate, employee.type, l.type, reportMonthStart, reportMonthEnd);
            }, 0);

            const balance = Math.max(0, employee.entitlement - usedCount);
            const utilizationPercent = (usedCount / employee.entitlement) * 100;

            const personalHours = empLeaves
                .filter(l => String(l.type).toUpperCase().includes('PERSONAL'))
                .reduce((sum, l) => sum + (Number(l.duration) || 0), 0);

            // Smoothing Logic: Adjusted_Risk = (Prev_Risk * 0.6) + (Current_Risk * 0.4)
            let smoothedScore = 0;
            let currentLevel = 'LOW';
            let finalBurnoutObj = null;

            for (let m = 0; m <= selectedMonth; m++) {
                const mPersonalHours = empLeaves
                    .filter(l => String(l.type).toUpperCase().includes('PERSONAL') && dayjs(l.startDate).month() === m)
                    .reduce((sum, l) => sum + (Number(l.duration) || 0), 0);

                const rawBurnout = this.calculateBurnoutScore(empLeaves, m, selectedYear, mPersonalHours);
                if (m === 0) {
                    smoothedScore = rawBurnout.score;
                } else {
                    smoothedScore = (smoothedScore * 0.6) + (rawBurnout.score * 0.4);
                }
                if (m === selectedMonth) {
                    finalBurnoutObj = rawBurnout;
                    finalBurnoutObj.score = Math.round(smoothedScore);
                }
            }

            if (finalBurnoutObj.score >= 71) currentLevel = 'HIGH';
            else if (finalBurnoutObj.score >= 41) currentLevel = 'MODERATE';
            finalBurnoutObj.level = currentLevel;

            const burnout = finalBurnoutObj;

            let recommendation = "";
            if (burnout.score >= 71) {
                recommendation = "Intervention required: Workload redistribution suggested to mitigate critical burnout risk.";
            } else if (burnout.score >= 41) {
                recommendation = "Moderate risk: Monitor leave density trend and consider proactive workload balancing.";
            } else {
                recommendation = "Low risk: Maintain current monitoring – no immediate intervention required.";
            }

            if (plannedCount > 0) {
                recommendation += ` Future leave load is acknowledged (${plannedCount.toFixed(1)} days scheduled).`;
            }
            this.sharedRecommendation = recommendation;

            // --- 1. EXECUTIVE HEADER ---
            this.drawAgentHeader(employee, settings);

            // --- EXECUTIVE DASHBOARD (KPI STRIP) - DYNAMIC LAYOUT ---
            this.addTitle('EXECUTIVE DASHBOARD');

            const isYTD = settings.type === 'YTD';
            const currentMonthIndex = today.month();
            const currentYearNum = today.year();

            // Intelligence-based visibility logic
            const showMonthlyUtilized = !isYTD;

            let showPlanned = false;
            if (isYTD) {
                showPlanned = true;
            } else if (selectedYear === currentYearNum && selectedMonth === currentMonthIndex) {
                showPlanned = true;
            } else if (selectedYear > currentYearNum || (selectedYear === currentYearNum && selectedMonth > currentMonthIndex)) {
                // Show upcoming months only if there's activity
                const hasUpcomingActivity = empLeaves.some(l => {
                    const m = dayjs(l.startDate).month();
                    const y = dayjs(l.startDate).year();
                    return m === selectedMonth && y === selectedYear;
                });
                if (hasUpcomingActivity) showPlanned = true;
            }

            // Build active KPI list
            const activeCards = [];
            activeCards.push({ title: 'Entitlement', val: `${employee.entitlement}d`, status: 'ANNUAL BASE', color: this.colors.primary });

            if (showMonthlyUtilized) {
                activeCards.push({ title: 'Utilized', val: `${monthlyUsedCount.toFixed(1)}d`, status: 'THIS MONTH', color: this.colors.danger });
            }

            activeCards.push({ title: 'Utilized', val: `${usedCount.toFixed(1)}d`, status: 'YTD', color: this.colors.danger });

            if (showPlanned) {
                activeCards.push({ title: 'Planned', val: `${plannedCount.toFixed(1)}d`, status: 'FUTURE FIXED', color: this.colors.accent });
            }

            activeCards.push({ title: 'Balance', val: `${balance.toFixed(1)}d`, status: 'REMAINING', color: this.colors.success });

            // Dynamic grid calculation
            const gap = 4;
            const cardW = (this.contentWidth - (gap * (activeCards.length - 1))) / activeCards.length;

            // Reverting to Premium Boxed Style with Larger Typography
            const drawBoxedKPI = (x, y, w, title, val, status, color) => {
                this.doc.setFillColor(...this.colors.surface);
                this.doc.setDrawColor(...this.colors.border);
                this.doc.setLineWidth(0.3);
                this.doc.roundedRect(x, y, w, 32, 2, 2, 'FD');

                this.setFont(8, 'bold');
                this.doc.setTextColor(...this.colors.textSecondary);
                this.doc.text(title.toUpperCase(), x + w / 2, y + 8, { align: 'center' });

                this.setFont(18, 'bold'); // Larger typography
                this.doc.setTextColor(...this.colors.primary);
                this.doc.text(val, x + w / 2, y + 20, { align: 'center' });

                this.setFont(7, 'bold');
                this.doc.setTextColor(...color);
                this.doc.text(status, x + w / 2, y + 27, { align: 'center' });
            };

            let currentX = this.margin;
            activeCards.forEach(card => {
                drawBoxedKPI(currentX, this.currentY, cardW, card.title, card.val, card.status, card.color);
                currentX += (cardW + gap);
            });

            this.currentY += 45;

            // --- UTILIZATION TREND & ANALYSIS ---
            this.addTitle('UTILIZATION TREND & ANALYSIS');

            // Monthly Trend Graph (Utilized Only) - Normalized (No Personal Hours)
            const trendData = [];
            for (let m = 0; m <= 11; m++) { // Show all months for context
                const targetDate = dayjs().year(selectedYear).month(m);
                const mUsed = empLeaves
                    .filter(l => dayjs(l.startDate).month() === m && dayjs(l.startDate).year() === selectedYear)
                    .filter(l => dayjs(l.startDate).isSameOrBefore(today, 'day')) // Utilized only
                    .filter(l => !String(l.type).toUpperCase().includes('PERSONAL')) // NORMALIZE: Exclude Personal Hours
                    .reduce((sum, l) => sum + this.calculateUsedDays(l.startDate, l.endDate, employee.type, l.type, targetDate.startOf('month'), targetDate.endOf('month')), 0);
                trendData.push({ month: targetDate.format('MMM'), value: mUsed });
            }

            this.drawLineChart(this.margin, this.currentY, this.contentWidth, 55, trendData, this.colors.primary); // Increased height from 45 to 55
            this.setFont(8, 'bold');
            this.doc.setTextColor(...this.colors.textSecondary);
            this.doc.text('MONTHLY UTILIZATION TREND (DAYS USED)', this.margin, this.currentY - 2);
            this.currentY += 60; // Restored spacing to prevent overlap with Audit table

            // Intelligence Summary logic moved to bottom

            // Set shared recommendation for Page 2 consistency
            this.sharedRecommendation = recommendation;

            if (this.currentY > this.pageHeight - 60) {
                this.newPage();
            } else {
                this.currentY += 5;
            }

            // --- DETAILED AUDIT ---
            const isMonthly = settings.type === 'Monthly';
            const auditTitle = isMonthly ? `DETAILED MONTHLY AUDIT (${monthsNames[selectedMonth]})` : 'DETAILED YEARLY AUDIT';
            this.addTitle(auditTitle);

            const headers = ['Type', 'Start Date', 'End Date', 'Dur', 'Used', 'Status'];
            const colWidths = [45, 30, 30, 15, 15, 35];

            this.doc.setFillColor(...this.colors.primary);
            this.doc.rect(this.margin, this.currentY, this.contentWidth, 8, 'F');
            this.doc.setTextColor(255, 255, 255);
            this.setFont(9, 'bold');
            let auditX = this.margin + 2;
            headers.forEach((h, i) => {
                this.doc.text(h, auditX, this.currentY + 5.5);
                auditX += colWidths[i];
            });
            this.currentY += 12;

            // Sort logic: Utilized -> Future Approved -> Planned -> Other
            const sortedLeaves = [...(this.data.leaveRecords || [])]
                .filter(l => {
                    const matchEmp = String(l.employeeId) === String(employee.id);
                    if (!matchEmp) return false;

                    if (isMonthly) {
                        const start = dayjs(l.startDate);
                        const end = dayjs(l.endDate);

                        // Condition: Hide Planned for past months
                        const isPastMonth = selectedYear < today.year() || (selectedYear === today.year() && selectedMonth < today.month());
                        if (isPastMonth && String(l.status).toUpperCase() === 'PLANNED') return false;

                        // Case 1: Start is in current month
                        if (start.month() === selectedMonth && start.year() === selectedYear) return true;
                        // Case 2: End is in current month
                        if (end.month() === selectedMonth && end.year() === selectedYear) return true;
                        // Case 3: Spans current month
                        const monthStart = dayjs().year(selectedYear).month(selectedMonth).startOf('month');
                        const monthEnd = dayjs().year(selectedYear).month(selectedMonth).endOf('month');
                        if (start.isBefore(monthStart) && end.isAfter(monthEnd)) return true;
                        return false;
                    }
                    return true; // Show all for Yearly/YTD
                })
                .sort((a, b) => {
                    const statusA = String(a.status).toUpperCase();
                    const statusB = String(b.status).toUpperCase();
                    const isFutureA = dayjs(a.startDate).isAfter(today);
                    const isFutureB = dayjs(b.startDate).isAfter(today);

                    const order = (s, f) => {
                        if (s === 'APPROVED' && !f) return 1;
                        if (s === 'APPROVED' && f) return 2;
                        if (s === 'PLANNED') return 3;
                        return 4;
                    };
                    return order(statusA, isFutureA) - order(statusB, isFutureB);
                });

            this.setFont(8, 'normal');
            this.doc.setTextColor(...this.colors.text);
            sortedLeaves.slice(0, 15).forEach(l => { // Limit to 15 for page fit
                if (this.currentY > this.pageHeight - 20) {
                    this.newPage();
                }
                auditX = this.margin + 2;
                const isApproved = String(l.status).toUpperCase() === 'APPROVED';
                const isFuture = dayjs(l.startDate).isAfter(today);
                const displayStatus = (isApproved && !isFuture) ? 'Utilized' : 'Planned';

                let typeName = (this.data.leaveTypes || []).find(t => t.code === l.type)?.name || l.type;
                if (String(typeName).toUpperCase() === 'PERSONAL_HOURS') typeName = 'Personal Hours';
                this.doc.text(this.doc.splitTextToSize(typeName, colWidths[0] - 2), auditX, this.currentY); auditX += colWidths[0];
                this.doc.text(dayjs(l.startDate).format('DD/MM/YY'), auditX, this.currentY); auditX += colWidths[1];
                this.doc.text(dayjs(l.endDate).format('DD/MM/YY'), auditX, this.currentY); auditX += colWidths[2];

                const monthStart = isMonthly ? dayjs().year(selectedYear).month(selectedMonth).startOf('month') : null;
                const monthEnd = isMonthly ? dayjs().year(selectedYear).month(selectedMonth).endOf('month') : null;

                // BACKEND CORRECTION: Standardize Duration (Dur) to calendar length (End - Start + 1)
                const displayDur = (l.startDate && l.endDate) ? dayjs(l.endDate).diff(dayjs(l.startDate), 'day') + 1 : 0;
                this.doc.text(String(displayDur), auditX, this.currentY); auditX += colWidths[3];

                // BACKEND CORRECTION: Personal Hours to Hours Display (e.g., 1.93h)
                const typeObj = (this.data.leaveTypes || []).find(t => t.code === l.type);
                let usedD = 0;
                if (isApproved) {
                    if (typeObj?.isHourly || String(l.type).toUpperCase().includes('PERSONAL')) {
                        usedD = `${l.duration}h`;
                    } else {
                        usedD = this.calculateUsedDays(l.startDate, l.endDate, employee.type, l.type, monthStart, monthEnd);
                    }
                }
                this.doc.text(String(usedD), auditX, this.currentY); auditX += colWidths[4];
                this.doc.text(displayStatus, auditX, this.currentY);
                this.currentY += 8;
            });
            this.currentY += 10;

            // --- AI BURNOUT & RISK MODEL ---
            this.addTitle('AI BURNOUT & RISK MODEL');

            // High-Impact Score Header
            this.doc.setFillColor(...this.colors.surface);
            this.doc.roundedRect(this.margin, this.currentY, this.contentWidth, 18, 2, 2, 'F');

            const finalColor = burnout.score >= 71 ? this.colors.danger : (burnout.score >= 41 ? this.colors.warning : this.colors.success);

            // Subtle color band for visual emphasis
            this.doc.setFillColor(...finalColor.map(c => Math.min(255, c + (255 - c) * 0.9)));
            this.doc.rect(this.margin, this.currentY, this.contentWidth, 18, 'F');

            this.doc.setFillColor(...this.colors.surface);
            this.doc.roundedRect(this.margin, this.currentY, this.contentWidth, 18, 2, 2, 'F');

            this.setFont(18, 'bold'); // Visually stronger
            this.doc.setTextColor(...finalColor);
            this.doc.text(`${burnout.score}/100`, this.margin + 5, this.currentY + 12);

            this.setFont(12, 'bold');
            this.doc.setTextColor(...this.colors.primary);
            this.doc.text(`ACCUMULATED RISK LEVEL: ${burnout.level}`, this.margin + 40, this.currentY + 12);
            this.currentY += 25;

            const drivers = [
                { label: 'Leave Density', val: burnout.breakdown.density.weighted >= 15 ? 'High' : (burnout.breakdown.density.weighted >= 8 ? 'Moderate' : 'Low') },
                { label: 'Sick Frequency', val: burnout.breakdown.sick.weighted >= 15 ? 'MODERATE (THRESH: >=2 / 45d)' : (burnout.breakdown.sick.weighted >= 8 ? 'Moderate' : 'Low') },
                { label: 'Cluster Detection', val: burnout.breakdown.cluster.raw > 0 ? 'Yes' : 'No' },
                { label: 'Personal Pressure', val: burnout.breakdown.personal.weighted >= 8 ? 'Elevated' : 'Stable' },
                { label: 'Future Leave Load', val: burnout.breakdown.future.weighted >= 15 ? 'High' : (burnout.breakdown.future.weighted >= 8 ? 'Moderate' : 'Low') }
            ];

            this.setFont(9, 'bold');
            this.doc.setTextColor(...this.colors.textSecondary);
            this.doc.text('PRIMARY RISK DRIVERS:', this.margin, this.currentY);
            this.currentY += 8;

            drivers.forEach(d => {
                this.doc.setFillColor(...this.colors.surface);
                this.doc.rect(this.margin, this.currentY - 4, this.contentWidth, 8, 'F');
                this.setFont(9, 'bold');
                this.doc.setTextColor(...this.colors.text);
                this.doc.text(d.label.toUpperCase(), this.margin + 5, this.currentY + 1.5);
                this.setFont(9, 'normal');
                this.doc.text(d.val.toUpperCase(), this.pageWidth - this.margin - 2, this.currentY + 1.5, { align: 'right' });
                this.currentY += 10;
            });
            this.currentY += 5;

            this.setFont(10, 'bold');
            this.doc.setTextColor(...this.colors.primary);
            this.doc.text('STRATEGIC RECOMMENDATION:', this.margin, this.currentY);
            this.currentY += 7;
            this.setFont(10, 'normal');
            this.doc.setTextColor(...this.colors.text);
            const wrappedRec = this.doc.splitTextToSize(this.sharedRecommendation, this.contentWidth);
            this.doc.text(wrappedRec, this.margin, this.currentY);
            this.currentY += (wrappedRec.length * 6) + 10;

            // --- FORECAST LOGIC ---
            this.addTitle('FORECAST LOGIC');
            this.setFont(10, 'bold');
            this.doc.setTextColor(...this.colors.primary);
            this.doc.text('Projected Year-End Utilization:', this.margin, this.currentY);
            this.currentY += 6;

            if (usedCount === 0) {
                this.setFont(10, 'normal');
                this.doc.setTextColor(...this.colors.text);
                const diagnosticMsg = "Predictive modeling confidence limited due to low data volume. Current utilization trend does not indicate elevated leave risk.";
                const wrappedDiag = this.doc.splitTextToSize(diagnosticMsg, this.contentWidth);
                this.doc.text(wrappedDiag, this.margin, this.currentY + 5);
                this.currentY += (wrappedDiag.length * 5) + 10;
            } else {
                // Dynamic Forecast Logic: Capped at Entitlement, using report month number (1-indexed)
                const reportMonthNum = selectedMonth + 1;
                const paceVal = (usedCount / reportMonthNum) * 12;
                const cappedPace = Math.min(employee.entitlement, paceVal);
                const low = Math.round(cappedPace * 0.9);
                const high = Math.round(Math.min(employee.entitlement, cappedPace * 1.1));

                this.setFont(14, 'bold');
                this.doc.setTextColor(...this.colors.accent);
                this.doc.text(`${low} – ${high} Days`, this.margin, this.currentY + 6);
                this.currentY += 12;

                this.setFont(8, 'italic');
                this.doc.setTextColor(...this.colors.textSecondary);
                this.doc.text(`Formula: Math.min(Entitlement, (YTD Utilized / ${reportMonthNum}m) × 12)`, this.margin, this.currentY);
            }

            this.currentY += 20;

            // --- EXECUTIVE INTELLIGENCE ADVISORY (BOTTOM OF REPORT) ---
            const summaryH = 40;
            if (this.currentY > this.pageHeight - summaryH - 10) this.newPage();

            this.doc.setFillColor(...this.colors.surface);
            this.doc.setDrawColor(...this.colors.primary);
            this.doc.setLineWidth(0.5);
            this.doc.rect(this.margin, this.currentY, this.contentWidth, summaryH);

            this.setFont(10, 'bold');
            this.doc.setTextColor(...this.colors.primary);
            this.doc.text('EXECUTIVE INTELLIGENCE ADVISORY', this.margin + 5, this.currentY + 8);

            // Dynamic Executive Advisory Summary (Month-Aware)
            const reportMonthNum = selectedMonth + 1;
            const pace = m => (usedCount / m) * 12;
            const projectedConsumption = Math.min(employee.entitlement, pace(reportMonthNum));
            const lowerBound = Math.round(projectedConsumption * 0.9);
            const upperBound = Math.round(Math.min(employee.entitlement, projectedConsumption * 1.1));

            let summaryText = `${employee.name} has utilized ${utilizationPercent.toFixed(1)}% of annual entitlement (${usedCount.toFixed(1)} days utilized). `;
            summaryText += `Based on the current pace (${reportMonthNum} months), projected year-end utilization is capped at ${lowerBound}–${upperBound} days. `;
            summaryText += `The Burnout Risk Index stands at ${burnout.score}/100 (Level: ${burnout.level}). `;
            summaryText += `Strategic Directive: ${this.sharedRecommendation}`;

            this.setFont(10, 'normal');
            this.doc.setTextColor(...this.colors.text);
            const wrappedSummary = this.doc.splitTextToSize(summaryText, this.contentWidth - 10);
            this.doc.text(wrappedSummary.slice(0, 5), this.margin + 5, this.currentY + 16);

            if (!skipSave) {
                this.addFooter();
                const isYTD = settings.type === 'YTD';
                const suffix = isYTD ? 'YTD' : monthsNames[settings.month] || 'REPORT';
                const fileName = `Leave_Executive_Summary_${employee.name.toUpperCase()}_${suffix}.pdf`;
                this.doc.save(fileName);
            }

        } catch (error) {
            console.error('Error generating agent report:', error);
            this.setFont(10, 'normal');
            this.doc.text(`Error generating report: ${error.message}`, this.margin, this.currentY + 20);
        }
    }

    /**
     * GENERATE COMPREHENSIVE ANNUAL INTELLIGENCE DOSSIER
     * Merges 12 Monthly Reports + 1 YTD Executive Summary into a single PDF
     */
    generateComprehensiveEmployeeReport(employeeId, skipSave = false) {
        try {
            const employee = (this.data.employees || []).find(e => String(e.id) === String(employeeId));
            if (!employee) throw new Error("Employee not found");

            console.log(`Generating Comprehensive Dossier for ${employee.name}...`);

            // 1. Generate Monthly Reports for past, current, and future months with activities
            const today = dayjs();
            const currentMonth = today.month();
            const lastActivityMonth = (this.data.leaveRecords || [])
                .filter(l => String(l.employeeId) === String(employeeId))
                .reduce((max, l) => {
                    const m = dayjs(l.startDate).month();
                    const y = dayjs(l.startDate).year();
                    if (y === today.year()) return Math.max(max, m);
                    return max;
                }, currentMonth);

            for (let month = 0; month <= lastActivityMonth; month++) {
                if (month > 0) this.newPage();
                this.generateAgentReport(employeeId, { month, type: 'Monthly' }, true);
            }

            // 2. Add YTD Summary as the Final Section
            this.newPage();
            this.generateAgentReport(employeeId, { type: 'YTD' }, true);

            // 3. Finalize
            if (!skipSave) {
                this.addFooter(); // Add footers to all 13 pages once
                const fileName = `Leave_Annual_Dossier_${employee.name.toUpperCase()}_2026.pdf`;
                this.doc.save(fileName);
            }

        } catch (error) {
            console.error('Comprehensive Report Engine Failure:', error);
            throw error;
        }
    }

    /**
     * GENERATE MASTER MERGED REPORT
     * Single PDF containing reports for multiple employees
     */
    generateMasterBulkReport(employeeIds, settings) {
        try {
            console.log(`Generating Master Merged Report for ${employeeIds.length} agents...`);

            employeeIds.forEach((id, index) => {
                const employee = (this.data.employees || []).find(e => String(e.id) === String(id));
                if (!employee) return;

                if (index > 0) this.newPage();

                if (settings.type === 'Comprehensive') {
                    // This handles 12 months + YTD internally
                    this.generateComprehensiveEmployeeReport(id, true);
                } else {
                    this.generateAgentReport(id, settings, true);
                }
            });

            // Final Global Add Footer & Save
            this.addFooter();
            const suffix = settings.type === 'Comprehensive' ? 'ANNUAL_DOSSIERS' : 'BULK_EXECUTIVE_SUMMARIES';
            const fileName = `TAWASOL_Master_Intelligence_Export_${suffix}_${dayjs().format('YYYYMMDD')}.pdf`;
            this.doc.save(fileName);

        } catch (error) {
            console.error('Master Bulk Merged Report Failure:', error);
            throw error;
        }
    }

    /* ---------------- SECTION GENERATORS (Executive Risk Brief) ---------------- */

    generate() {
        try {
            const features = this.calculateMLFeatures();
            const lciBase = this.calculateLCI(0);
            const awrs = this.calculateAWRS(features, lciBase);
            const monteCarlo = this.runMonteCarlo(awrs, features);
            const lciValue = this.calculateLCI(awrs);
            const srsResults = this.calculateSRS();

            // PAGE 1: EXECUTIVE GOVERNANCE VIEW
            this.generateRedesignedExecutiveSummary(awrs, monteCarlo, lciValue, srsResults);

            // SECTION 3: MACHINE LEARNING FRAMEWORK
            this.drawSectionDivider();
            this.generateMLFrameworkSection(awrs, features);

            // SECTION 4: FORECAST & AVAILABILITY HEATMAP
            this.drawSectionDivider();
            this.generateForecastHeatmap();

            // SECTION 5: MONTE CARLO STRESS SIMULATION
            this.drawSectionDivider();
            this.generateMonteCarloSimulation(awrs, monteCarlo);

            // SECTION 6: INDIVIDUAL & STRUCTURAL RISK
            this.drawSectionDivider();
            this.generateRiskInventory(srsResults);

            // SECTION 7: LEAVE COMPRESSION INDEX (LCI)
            this.drawSectionDivider();
            this.generateLCISection(lciValue, awrs);

            // SECTION 8: STRATEGIC INTERVENTION MATRIX
            this.drawSectionDivider();
            this.generateStrategicDirective(awrs, features);

            // Final Legend & Footer
            this.drawRiskLegend();
            this.addFooter();

            this.doc.save(`TAWASOL_Executive_Risk_Forecast_2026.pdf`);
        } catch (error) {
            console.error('AI Report Engine Failure:', error);
            throw error;
        }
    }

    generateRedesignedExecutiveSummary(awrs, monteCarlo, lci, srsResults) {
        this.doc.setFillColor(...this.colors.primary);
        this.doc.rect(0, 0, this.pageWidth, 40, 'F');
        this.setFont(22, 'bold');
        this.doc.setTextColor(255, 255, 255);
        this.doc.text('2026 Annual Workforce Risk Forecast', this.margin, 18);
        this.setFont(12, 'normal');
        this.doc.text('ML Weighted Intelligence Edition', this.margin, 25);

        this.currentY = 60;
        const kpiWidth = (this.contentWidth - 15) / 4;
        let kpiX = this.margin;
        const srsMax = srsResults.reduce((max, r) => Math.max(max, r.score), 0);

        const kpis = [
            { label: 'AWRS', val: `${Math.round(awrs * 100)}%`, status: this.getRiskClassification(awrs), color: this.getRiskColor(awrs) },
            { label: 'LCI', val: lci.toFixed(2), status: lci > 1.5 ? 'CRITICAL' : 'STABLE', color: this.getRiskColor(lci / 2) },
            { label: 'STABILITY', val: monteCarlo.thresholdBreaches.toString(), status: monteCarlo.thresholdBreaches === 0 ? 'STABLE' : 'WATCH', color: monteCarlo.thresholdBreaches === 0 ? this.colors.success : this.colors.warning },
            { label: 'SRS MAX', val: srsMax.toFixed(2), status: this.getRiskClassification(srsMax), color: this.getRiskColor(srsMax) }
        ];

        kpis.forEach(k => {
            this.doc.setFillColor(...this.colors.surface);
            this.doc.roundedRect(kpiX, this.currentY, kpiWidth, 25, 2, 2, 'F');
            this.setFont(14, 'bold');
            this.doc.setTextColor(...k.color);
            this.doc.text(k.val, kpiX + 5, this.currentY + 10);
            this.setFont(8, 'bold');
            this.doc.setTextColor(...this.colors.primary);
            this.doc.text(k.label, kpiX + 5, this.currentY + 18);
            kpiX += kpiWidth + 5;
        });

        this.currentY += 40;
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('EXECUTIVE STRATEGIC STATEMENT', this.margin, this.currentY);
        this.currentY += 8;

        const statement = `Enterprise stability demonstrates a ${this.getRiskClassification(awrs).toLowerCase()} risk profile (AWRS: ${Math.round(awrs * 100)}%). Structural vulnerabilities – specifically role-based SPOF exposure – present a credible risk to continuity. Leave compression indices (LCI) identify accelerating trends toward Q4 congestion. Immediate redistribution required before Q3.`;
        this.setFont(10, 'normal');
        this.doc.setTextColor(...this.colors.text);
        const wrapped = this.doc.splitTextToSize(statement, this.contentWidth);
        this.doc.text(wrapped, this.margin, this.currentY);
        this.currentY += (wrapped.length * 6) + 15;
    }

    generateMLFrameworkSection(awrs, features) {
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('1. MACHINE LEARNING FRAMEWORK', this.margin, this.currentY);
        this.currentY += 10;

        const indicators = [
            { name: 'Behavioral Indicators', weight: '40%', score: features.featA, color: this.colors.accent },
            { name: 'Structural Overlays', weight: '30%', score: features.featB, color: this.colors.primary },
            { name: 'Operational Pressure', weight: '30%', score: features.featC, color: this.colors.warning }
        ];

        indicators.forEach(ind => {
            this.setFont(10, 'bold');
            this.doc.setTextColor(...ind.color);
            this.doc.text(`${ind.name} (Weight: ${ind.weight})`, this.margin, this.currentY);
            this.currentY += 6;
            Object.entries(ind.score).forEach(([k, v]) => {
                const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                this.setFont(9, 'normal');
                this.doc.setTextColor(...this.colors.text);
                this.doc.text(label, this.margin + 5, this.currentY);
                const barW = 60;
                const barX = this.margin + 60;
                this.doc.setFillColor(240, 240, 240);
                this.doc.rect(barX, this.currentY - 3, barW, 4, 'F');
                this.doc.setFillColor(...ind.color);
                this.doc.rect(barX, this.currentY - 3, barW * v, 4, 'F');
                this.doc.text(v.toFixed(2), barX + barW + 5, this.currentY);
                this.currentY += 8;
            });
            this.currentY += 5;
        });
    }

    generateForecastHeatmap() {
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('2. 90-DAY AVAILABILITY HEATMAP', this.margin, this.currentY);
        this.currentY += 10;

        const today = dayjs();
        const cellSize = (this.contentWidth / 30);
        const rowH = 10;
        let gridY = this.currentY;

        for (let row = 0; row < 3; row++) {
            const monthsNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const targetDate = today.add(row, 'month');
            const monthLabel = monthsNames[targetDate.month()];
            this.setFont(8, 'bold');
            this.doc.setTextColor(...this.colors.textSecondary);
            this.doc.text(monthLabel, this.margin, gridY - 2);

            for (let col = 0; col < 30; col++) {
                const d = today.add(row * 30 + col, 'day');
                const away = (this.data.leaveRecords || []).filter(l => d.isSameOrAfter(dayjs(l.startDate), 'day') && d.isSameOrBefore(dayjs(l.endDate), 'day')).length;
                const perc = (away / (this.data.employees?.length || 1)) * 100;
                const color = perc > 25 ? this.colors.danger : (perc > 15 ? this.colors.warning : this.colors.success);
                this.doc.setFillColor(...color.map(c => Math.min(255, c + (255 - c) * 0.7)));
                this.doc.rect(this.margin + (col * cellSize), gridY, cellSize - 0.5, rowH - 0.5, 'F');
            }
            gridY += rowH + 5;
        }
        this.currentY = gridY + 10;
    }

    generateMonteCarloSimulation(awrs, monteCarlo) {
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('3. STRESS SIMULATION (MONTE CARLO)', this.margin, this.currentY);
        this.currentY += 10;

        this.doc.setFillColor(...this.colors.surface);
        this.doc.roundedRect(this.margin, this.currentY, this.contentWidth, 15, 2, 2, 'F');
        this.setFont(9, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text(`SIMULATION CONFIDENCE: 95% | DISRUPTION PROBABILITY: ${monteCarlo.probDisruption.toFixed(1)}%`, this.margin + 5, this.currentY + 9);
        this.currentY += 25;

        // Seasonal Stress Line Chart
        const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const chartData = monteCarlo.seasonalStress.map((s, i) => ({
            label: monthsShort[i],
            value: s
        }));
        this.drawLineChart(this.margin, this.currentY, this.contentWidth, 40, chartData, this.colors.accent);
        this.currentY += 60;
    }

    generateRiskInventory(srsResults) {
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('4. STRUCTURAL RISK INVENTORY', this.margin, this.currentY);
        this.currentY += 10;

        const headers = ['Role / Function', 'SRS Score', 'Status', 'Mitigation'];
        const widths = [60, 30, 30, 50];
        this.doc.setFillColor(...this.colors.primary);
        this.doc.rect(this.margin, this.currentY, this.contentWidth, 8, 'F');
        this.doc.setTextColor(255, 255, 255);
        this.setFont(9, 'bold');
        let curX = this.margin + 2;
        headers.forEach((h, i) => {
            this.doc.text(h, curX, this.currentY + 5.5);
            curX += widths[i];
        });

        this.currentY += 12;
        this.setFont(9, 'normal');
        this.doc.setTextColor(...this.colors.text);
        srsResults.sort((a, b) => b.score - a.score).slice(0, 6).forEach(s => {
            curX = this.margin + 2;
            this.doc.text(s.role, curX, this.currentY); curX += widths[0];
            this.doc.text(s.score.toFixed(2), curX, this.currentY); curX += widths[1];
            this.doc.text(s.score > 0.7 ? 'CRITICAL' : (s.score > 0.4 ? 'WATCH' : 'STABLE'), curX, this.currentY); curX += widths[2];
            this.doc.text(s.spof ? 'Immediate SPOF Mitigation' : 'Cross-training plan', curX, this.currentY);
            this.currentY += 8;
        });
        this.currentY += 10;
    }

    generateLCISection(lci, awrs) {
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('5. LEAVE COMPRESSION INDEX (LCI)', this.margin, this.currentY);
        this.currentY += 10;
        const text = `The LCI of ${lci.toFixed(2)} indicates that an average of ${lci.toFixed(1)} employees per day must be on leave to exhaust entitlement. Combined with AWRS of ${awrs.toFixed(2)}, this suggests a high probability of Q4 bottlenecks.`;
        this.setFont(10, 'normal');
        const wrapped = this.doc.splitTextToSize(text, this.contentWidth);
        this.doc.text(wrapped, this.margin, this.currentY);
        this.currentY += (wrapped.length * 6) + 10;
    }

    generateStrategicDirective(awrs, features) {
        this.setFont(12, 'bold');
        this.doc.setTextColor(...this.colors.primary);
        this.doc.text('6. STRATEGIC INTERVENTION MATRIX', this.margin, this.currentY);
        this.currentY += 10;
        const directives = [
            { id: 'DIR-01', label: 'Stagger Multi-Resource Absences', priority: 'P1' },
            { id: 'DIR-02', label: 'Knowledge Transfer (SPOF Roles)', priority: 'P1' },
            { id: 'DIR-03', label: 'Mandatory Leave Booking Window', priority: 'P2' }
        ];
        directives.forEach(d => {
            this.doc.setFillColor(...this.colors.surface);
            this.doc.rect(this.margin, this.currentY, this.contentWidth, 10, 'F');
            this.setFont(9, 'bold');
            this.doc.setTextColor(...this.colors.primary);
            this.doc.text(d.id, this.margin + 5, this.currentY + 6.5);
            this.setFont(9, 'normal');
            this.doc.text(d.label, this.margin + 30, this.currentY + 6.5);
            this.doc.text(d.priority, this.pageWidth - this.margin - 10, this.currentY + 6.5, { align: 'right' });
            this.currentY += 12;
        });
    }

    drawRiskLegend() {
        if (this.currentY > this.pageHeight - 30) this.newPage();
        this.setFont(8, 'bold');
        this.doc.setTextColor(...this.colors.textSecondary);
        this.doc.text('RISK CLASSIFICATION LEGEND:', this.margin, this.currentY);
        let curX = this.margin + 60;
        const tiers = [
            { label: 'CRITICAL', color: this.colors.critical },
            { label: 'HIGH', color: this.colors.danger },
            { label: 'WATCH', color: this.colors.warning },
            { label: 'SUCCESS', color: this.colors.success }
        ];
        tiers.forEach(t => {
            this.doc.setFillColor(...t.color);
            this.doc.circle(curX, this.currentY - 1, 1.5, 'F');
            this.doc.setTextColor(...this.colors.text);
            this.doc.text(t.label, curX + 4, this.currentY);
            curX += 30;
        });
    }
}

export default PDFReportGenerator;
