// // // import jsPDF from "jspdf";
// // // import autoTable from "jspdf-autotable";

// // // function plainAmount(v: number | null): string {
// // //   if (v == null) return "—";
// // //   return Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// // // }
// // // function rsAmount(v: number | null): string {
// // //   if (v == null) return "—";
// // //   return `Rs. ${plainAmount(v)}`;
// // // }

// // // const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// // // const INK: [number, number, number] = [20, 23, 31];
// // // const MUTED: [number, number, number] = [78, 84, 98];
// // // const HAIRLINE: [number, number, number] = [220, 221, 228];
// // // const SUCCESS: [number, number, number] = [15, 138, 66];
// // // const DANGER: [number, number, number] = [200, 30, 30];
// // // const WARNING: [number, number, number] = [180, 95, 6];
// // // const PAGE_BOTTOM_SAFE = 60;

// // // function hexToRgb(hex?: string | null): [number, number, number] | null {
// // //   if (!hex) return null;
// // //   const m = hex.replace("#", "");
// // //   const bigint = parseInt(m, 16);
// // //   if (isNaN(bigint)) return null;
// // //   return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
// // // }
// // // function lightTint(
// // //   rgb: [number, number, number],
// // //   t = 0.08,
// // // ): [number, number, number] {
// // //   return rgb.map((c) => Math.round(255 - t * (255 - c))) as [
// // //     number,
// // //     number,
// // //     number,
// // //   ];
// // // }
// // // function darkenTint(
// // //   rgb: [number, number, number],
// // //   t = 0.2,
// // // ): [number, number, number] {
// // //   return rgb.map((c) => Math.round(c * (1 - t))) as [number, number, number];
// // // }

// // // async function fetchImageAsDataUrl(
// // //   url?: string | null,
// // // ): Promise<{ dataUrl: string; format: string } | null> {
// // //   if (!url) return null;
// // //   try {
// // //     const res = await fetch(url);
// // //     if (!res.ok) return null;
// // //     const arrayBuffer = await res.arrayBuffer();
// // //     const base64 = Buffer.from(arrayBuffer).toString("base64");
// // //     const contentType = res.headers.get("content-type") || "image/png";
// // //     const format = contentType.includes("png")
// // //       ? "PNG"
// // //       : contentType.includes("webp")
// // //         ? "WEBP"
// // //         : "JPEG";
// // //     return { dataUrl: `data:${contentType};base64,${base64}`, format };
// // //   } catch (err) {
// // //     console.warn("[Cash Drawer PDF] Logo could not be loaded", err);
// // //     return null;
// // //   }
// // // }

// // // function truncate(doc: jsPDF, text: string, maxWidth: number): string {
// // //   let s = String(text);
// // //   if (doc.getTextWidth(s) <= maxWidth) return s;
// // //   while (s.length > 1 && doc.getTextWidth(s + "…") > maxWidth) {
// // //     s = s.slice(0, -1);
// // //   }
// // //   return s + "…";
// // // }

// // // const TABLE_HEAD = (dark: [number, number, number]) => ({
// // //   fillColor: dark,
// // //   textColor: 255,
// // //   fontSize: 8.6,
// // //   fontStyle: "bold" as const,
// // //   valign: "middle" as const,
// // // });

// // // export interface ExpenseEntry {
// // //   time: Date | string;
// // //   account: "main" | "petty";
// // //   amount: number;
// // //   note: string;
// // //   performedByName: string;
// // // }

// // // export interface CashDrawerPdfInput {
// // //   tenantName: string;
// // //   tenantLogoUrl?: string | null;
// // //   tenantColor?: string | null;
// // //   dateLabel: string;
// // //   branchLabel: string;
// // //   openingMain: number | null;
// // //   closingMain: number | null;
// // //   openingPetty: number | null;
// // //   closingPetty: number | null;
// // //   cashSalesTotal: number;
// // //   // NEW (Phase E) - where today's cash sales actually came from (card
// // //   // recharges/reissues, direct sales, party/booking payments). Always
// // //   // sums to exactly cashSalesTotal - same ledger rows, grouped one
// // //   // level finer. Optional so a caller on an older contract (or a
// // //   // zero-cash day) doesn't need to supply it.
// // //   cashSalesBySource?: { sourceType: string; label: string; amount: number }[];
// // //   expensesFromMain: number;
// // //   expensesFromPetty: number;
// // //   transferredToPetty: number;
// // //   expenseEntries: ExpenseEntry[];
// // //   isClosed: boolean;
// // //   varianceMain: number | null;
// // //   variancePetty: number | null;
// // // }

// // // export async function buildCashDrawerPdfBuffer(
// // //   input: CashDrawerPdfInput,
// // // ): Promise<Buffer> {
// // //   const {
// // //     tenantName,
// // //     tenantLogoUrl,
// // //     tenantColor,
// // //     dateLabel,
// // //     branchLabel,
// // //     openingMain,
// // //     closingMain,
// // //     openingPetty,
// // //     closingPetty,
// // //     cashSalesTotal,
// // //     cashSalesBySource,
// // //     expensesFromMain,
// // //     expensesFromPetty,
// // //     transferredToPetty,
// // //     expenseEntries,
// // //     isClosed,
// // //     varianceMain,
// // //     variancePetty,
// // //   } = input;

// // //   const doc = new jsPDF({ unit: "pt", format: "a4" });
// // //   const pageWidth = doc.internal.pageSize.getWidth();
// // //   const pageHeight = doc.internal.pageSize.getHeight();
// // //   const margin = 40;
// // //   const contentRight = pageWidth - margin;
// // //   const contentWidth = pageWidth - margin * 2;
// // //   const inset = 14;

// // //   const brand = hexToRgb(tenantColor) || BRAND_DEFAULT;
// // //   const brandDark = darkenTint(brand, 0.25);
// // //   const CARD_BG = lightTint(brand, 0.07);

// // //   const logo = await fetchImageAsDataUrl(tenantLogoUrl);

// // //   const decoratePage = () => {
// // //     doc.setFillColor(...brand);
// // //     doc.rect(0, 0, pageWidth, 6, "F");
// // //     doc.setFillColor(...brandDark);
// // //     doc.rect(0, 0, pageWidth, 2, "F");
// // //   };

// // //   let y = 0;
// // //   const newPage = () => {
// // //     doc.addPage();
// // //     decoratePage();
// // //     y = margin + 8;
// // //   };
// // //   const ensureSpace = (needed: number) => {
// // //     if (y + needed > pageHeight - PAGE_BOTTOM_SAFE) newPage();
// // //   };

// // //   const sectionHeading = (text: string, ly: number) => {
// // //     doc.setFillColor(...brand);
// // //     doc.roundedRect(margin, ly - 12, 4, 15, 1.5, 1.5, "F");
// // //     doc.setFontSize(13);
// // //     doc.setFont(undefined as any, "bold");
// // //     doc.setTextColor(...INK);
// // //     doc.text(text, margin + 12, ly);
// // //     doc.setFont(undefined as any, "normal");
// // //     return ly + 23;
// // //   };

// // //   // FIXED - genuinely the same CARD_H/MAX_PER_ROW/gap constants and
// // //   // equal-width-column math eodPdfServer.ts uses for its stat cards,
// // //   // so every row of cards here lines up pixel-for-pixel the same way
// // //   // the EOD report's cards do - same card height, same gap, same
// // //   // left-accent-bar treatment, same label/value/sub typography.
// // //   const CARD_H = 64;
// // //   const ROW_GAP = 10;
// // //   const GAP = 8;

// // //   const drawStatCard = (
// // //     x: number,
// // //     cardY: number,
// // //     w: number,
// // //     item: {
// // //       label: string;
// // //       value: string;
// // //       sub?: string;
// // //       color?: [number, number, number];
// // //     },
// // //   ) => {
// // //     const { label, value, sub, color } = item;
// // //     doc.setFillColor(...CARD_BG);
// // //     doc.roundedRect(x, cardY, w, CARD_H, 7, 7, "F");
// // //     doc.setFillColor(...(color || brand));
// // //     doc.roundedRect(x, cardY, 4, CARD_H, 2, 2, "F");

// // //     const textX = x + inset;
// // //     const textW = w - inset - 10;
// // //     doc.setFontSize(7.6);
// // //     doc.setFont(undefined as any, "bold");
// // //     doc.setTextColor(...MUTED);
// // //     doc.text(truncate(doc, label.toUpperCase(), textW), textX, cardY + 18);
// // //     doc.setFontSize(15.5);
// // //     doc.setFont(undefined as any, "bold");
// // //     doc.setTextColor(...(color || INK));
// // //     doc.text(truncate(doc, value, textW), textX, cardY + 39);
// // //     if (sub) {
// // //       doc.setFontSize(7.6);
// // //       doc.setFont(undefined as any, "bold");
// // //       doc.setTextColor(...MUTED);
// // //       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
// // //     }
// // //   };

// // //   // Equal-width row for however many cards are passed - genuinely
// // //   // the same approach as eodPdfServer.ts's drawStatRow, just without
// // //   // its MAX_PER_ROW=3 wrap (this report never needs more than 4
// // //   // cards in a row, and 4 equal columns still read cleanly at A4
// // //   // width).
// // //   const drawStatRow = (startY: number, items: any[]) => {
// // //     const w = (contentWidth - GAP * (items.length - 1)) / items.length;
// // //     items.forEach((it, idx) =>
// // //       drawStatCard(margin + idx * (w + GAP), startY, w, it),
// // //     );
// // //     return startY + CARD_H + ROW_GAP;
// // //   };

// // //   /* ── Header ─────────────────────────────────────────────── */
// // //   decoratePage();
// // //   y = 52;
// // //   const logoSize = 44;
// // //   if (logo) {
// // //     try {
// // //       doc.setFillColor(...CARD_BG);
// // //       doc.roundedRect(margin - 4, 18, logoSize + 8, logoSize + 8, 8, 8, "F");
// // //       doc.addImage(logo.dataUrl, logo.format, margin, 22, logoSize, logoSize);
// // //     } catch {}
// // //   } else {
// // //     const initial = (tenantName || "G").trim()[0]?.toUpperCase() || "G";
// // //     doc.setFillColor(...brand);
// // //     doc.circle(margin + logoSize / 2, 22 + logoSize / 2, logoSize / 2, "F");
// // //     doc.setFontSize(21);
// // //     doc.setFont(undefined as any, "bold");
// // //     doc.setTextColor(255, 255, 255);
// // //     doc.text(initial, margin + logoSize / 2, 22 + logoSize / 2 + 7.5, {
// // //       align: "center",
// // //     });
// // //     doc.setFont(undefined as any, "normal");
// // //   }

// // //   const titleX = margin + logoSize + 16;
// // //   doc.setFontSize(19);
// // //   doc.setFont(undefined as any, "bold");
// // //   doc.setTextColor(...INK);
// // //   doc.text(truncate(doc, tenantName || "GameOn India", 260), titleX, y - 12);
// // //   doc.setFontSize(10.5);
// // //   doc.setFont(undefined as any, "bold");
// // //   doc.setTextColor(...brand);
// // //   doc.text("Cash Drawer Daily Report", titleX, y + 5);

// // //   const branchText = branchLabel || "Branch";
// // //   doc.setFontSize(9);
// // //   doc.setFont(undefined as any, "bold");
// // //   const pillW = doc.getTextWidth(branchText) + 22;
// // //   doc.setFillColor(...brand);
// // //   doc.roundedRect(contentRight - pillW, 26, pillW, 19, 9.5, 9.5, "F");
// // //   doc.setTextColor(255, 255, 255);
// // //   doc.text(branchText, contentRight - pillW / 2, 39, { align: "center" });

// // //   doc.setFontSize(8.8);
// // //   doc.setFont(undefined as any, "bold");
// // //   doc.setTextColor(...MUTED);
// // //   doc.text(dateLabel, contentRight, 58, { align: "right" });

// // //   y = 88;
// // //   doc.setDrawColor(...HAIRLINE);
// // //   doc.setLineWidth(0.6);
// // //   doc.line(margin, y, contentRight, y);
// // //   y += 20;

// // //   // Status pill
// // //   const statusColor = isClosed ? SUCCESS : WARNING;
// // //   const statusText = isClosed ? "Day Closed & Reconciled" : "Not Yet Closed";
// // //   doc.setFillColor(...lightTint(statusColor, 0.1));
// // //   doc.roundedRect(margin, y, contentWidth, 24, 6, 6, "F");
// // //   doc.setFillColor(...statusColor);
// // //   doc.circle(margin + 16, y + 12, 4, "F");
// // //   doc.setFontSize(9.5);
// // //   doc.setFont(undefined as any, "bold");
// // //   doc.setTextColor(...statusColor);
// // //   doc.text(statusText, margin + 26, y + 15.5);
// // //   y += 38;

// // //   /* ── Main Cash — genuinely 2 even rows of cards, matching EOD ── */
// // //   y = sectionHeading("Main Cash", y);
// // //   y = drawStatRow(y, [
// // //     { label: "Opening", value: rsAmount(openingMain), color: INK },
// // //     { label: "Cash Sales", value: rsAmount(cashSalesTotal), color: SUCCESS },
// // //     {
// // //       label: "Expenses",
// // //       value: `- ${rsAmount(expensesFromMain)}`,
// // //       color: DANGER,
// // //     },
// // //     {
// // //       label: "To Petty",
// // //       value: `- ${rsAmount(transferredToPetty)}`,
// // //       color: WARNING,
// // //     },
// // //   ]);
// // //   y = drawStatRow(y, [
// // //     {
// // //       label: "Closing Balance (Main)",
// // //       value: rsAmount(closingMain),
// // //       color: brand,
// // //       sub:
// // //         isClosed && varianceMain != null && Math.abs(varianceMain) >= 0.01
// // //           ? `Variance: ${varianceMain > 0 ? "+" : ""}${rsAmount(varianceMain)}`
// // //           : isClosed
// // //             ? "Counted matched exactly"
// // //             : "Not yet closed",
// // //     },
// // //   ]);
// // //   y += 14;

// // //   /* ── NEW (Phase E) - Cash Sales by source. "Cash Sales" above is
// // //      one lump figure; this breaks it down by WHERE it actually came
// // //      from - card recharges/reissues, direct sales, or party/booking
// // //      payments - all three of which feed the same drawer since Phase
// // //      B. The three rows always sum to exactly the Cash Sales figure
// // //      above (same ledger rows, grouped one level finer), so this is
// // //      new visibility, not a second, possibly-disagreeing total. Shown
// // //      only when there's more than one source today - a branch that
// // //      only ever takes card recharges in cash gains nothing from a
// // //      one-row "breakdown" repeating the same number. ──────────── */
// // //   if (cashSalesBySource && cashSalesBySource.length > 1) {
// // //     ensureSpace(24 + cashSalesBySource.length * 20 + 14);
// // //     autoTable(doc, {
// // //       startY: y,
// // //       margin: { left: margin, right: margin },
// // //       head: [["Cash Sales — by Source", "Amount"]],
// // //       body: [
// // //         ...cashSalesBySource.map((s) => [s.label, rsAmount(s.amount)]),
// // //         [
// // //           { content: "Total", styles: { fontStyle: "bold" } },
// // //           rsAmount(cashSalesTotal),
// // //         ],
// // //       ],
// // //       theme: "plain",
// // //       styles: {
// // //         fontSize: 8.4,
// // //         cellPadding: { top: 5, bottom: 5, left: 10, right: 10 },
// // //         textColor: MUTED,
// // //       },
// // //       headStyles: { ...TABLE_HEAD(brand), fontSize: 8 },
// // //       columnStyles: { 1: { halign: "right", textColor: INK } },
// // //       didParseCell: (d) => {
// // //         if (d.row.index === cashSalesBySource.length) {
// // //           d.cell.styles.fontStyle = "bold";
// // //           d.cell.styles.textColor = INK;
// // //           d.cell.styles.fillColor = CARD_BG;
// // //         }
// // //       },
// // //       willDrawPage: decoratePage,
// // //     });
// // //     y = (doc as any).lastAutoTable.finalY + 16;
// // //   }

// // //   /* ── Petty Cash — genuinely same alignment language ──────── */
// // //   y = sectionHeading("Petty Cash", y);
// // //   y = drawStatRow(y, [
// // //     { label: "Opening", value: rsAmount(openingPetty), color: INK },
// // //     {
// // //       label: "Received from Main",
// // //       value: `+ ${rsAmount(transferredToPetty)}`,
// // //       color: SUCCESS,
// // //     },
// // //     {
// // //       label: "Expenses",
// // //       value: `- ${rsAmount(expensesFromPetty)}`,
// // //       color: DANGER,
// // //     },
// // //   ]);
// // //   y = drawStatRow(y, [
// // //     {
// // //       label: "Closing Balance (Petty)",
// // //       value: rsAmount(closingPetty),
// // //       color: brand,
// // //       sub:
// // //         isClosed && variancePetty != null && Math.abs(variancePetty) >= 0.01
// // //           ? `Variance: ${variancePetty > 0 ? "+" : ""}${rsAmount(variancePetty)}`
// // //           : isClosed
// // //             ? "Counted matched exactly"
// // //             : "Not yet closed",
// // //     },
// // //   ]);
// // //   y += 18;

// // //   /* ── Itemized Expenses — the actual ask ───────────────────── */
// // //   ensureSpace(80);
// // //   if (expenseEntries.length > 0) {
// // //     y = sectionHeading(`Today's Expenses (${expenseEntries.length})`, y);
// // //     autoTable(doc, {
// // //       startY: y,
// // //       margin: { left: margin, right: margin },
// // //       head: [["Time", "Account", "Reason", "By", "Amount"]],
// // //       body: [
// // //         ...expenseEntries.map((e) => [
// // //           new Date(e.time).toLocaleTimeString("en-IN", {
// // //             hour: "2-digit",
// // //             minute: "2-digit",
// // //             timeZone: "Asia/Kolkata",
// // //           }),
// // //           e.account === "main" ? "Main" : "Petty",
// // //           e.note,
// // //           e.performedByName,
// // //           rsAmount(e.amount),
// // //         ]),
// // //         [
// // //           { content: "Total", colSpan: 4 },
// // //           rsAmount(expensesFromMain + expensesFromPetty),
// // //         ],
// // //       ],
// // //       theme: "striped",
// // //       // FIXED - genuinely explicit fixed column widths now (instead
// // //       // of autoTable's default auto-sizing, which could squeeze or
// // //       // stretch columns unevenly depending on content length) - Time
// // //       // and Account stay narrow and left-aligned, Reason/By share the
// // //       // remaining space, Amount is a fixed right-aligned column -
// // //       // exactly the predictable, EOD-style table alignment asked for.
// // //       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
// // //       headStyles: TABLE_HEAD(brand),
// // //       columnStyles: {
// // //         0: { cellWidth: 55 },
// // //         1: { cellWidth: 50 },
// // //         2: { cellWidth: "auto" },
// // //         3: { cellWidth: 80 },
// // //         4: { cellWidth: 75, halign: "right" },
// // //       },
// // //       didParseCell: (d) => {
// // //         const rawRow = d.row.raw as any[];
// // //         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
// // //           d.cell.styles.fontStyle = "bold";
// // //           d.cell.styles.fillColor = CARD_BG;
// // //         }
// // //       },
// // //       willDrawPage: decoratePage,
// // //     });
// // //     y = (doc as any).lastAutoTable.finalY + 20;
// // //   } else {
// // //     ensureSpace(50);
// // //     doc.setFillColor(...CARD_BG);
// // //     doc.roundedRect(margin, y, contentWidth, 34, 7, 7, "F");
// // //     doc.setFontSize(9.5);
// // //     doc.setFont(undefined as any, "bold");
// // //     doc.setTextColor(...MUTED);
// // //     doc.text("No expenses recorded today.", margin + inset, y + 21);
// // //     doc.setFont(undefined as any, "normal");
// // //     y += 50;
// // //   }

// // //   /* ── Footer ───────────────────────────────────────────────── */
// // //   const pageCount = (doc.internal as any).getNumberOfPages();
// // //   for (let p = 1; p <= pageCount; p++) {
// // //     doc.setPage(p);
// // //     doc.setDrawColor(...HAIRLINE);
// // //     doc.setLineWidth(0.6);
// // //     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
// // //     doc.setFontSize(7.8);
// // //     doc.setFont(undefined as any, "bold");
// // //     doc.setTextColor(...MUTED);
// // //     doc.text(
// // //       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "Branch"}`,
// // //       margin,
// // //       pageHeight - 26,
// // //     );
// // //     doc.setFontSize(9);
// // //     doc.setTextColor(...INK);
// // //     doc.text(`Page ${p} of ${pageCount}`, contentRight, pageHeight - 26, {
// // //       align: "right",
// // //     });
// // //   }

// // //   const arrayBuffer = doc.output("arraybuffer");
// // //   return Buffer.from(arrayBuffer);
// // // }

// // import jsPDF from "jspdf";
// // import autoTable from "jspdf-autotable";

// // function plainAmount(v: number | null): string {
// //   if (v == null) return "—";
// //   return Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// // }
// // function rsAmount(v: number | null): string {
// //   if (v == null) return "—";
// //   return `Rs. ${plainAmount(v)}`;
// // }

// // const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// // const INK: [number, number, number] = [20, 23, 31];
// // const MUTED: [number, number, number] = [78, 84, 98];
// // const HAIRLINE: [number, number, number] = [220, 221, 228];
// // const SUCCESS: [number, number, number] = [15, 138, 66];
// // const DANGER: [number, number, number] = [200, 30, 30];
// // const WARNING: [number, number, number] = [180, 95, 6];
// // const PAGE_BOTTOM_SAFE = 60;

// // function hexToRgb(hex?: string | null): [number, number, number] | null {
// //   if (!hex) return null;
// //   const m = hex.replace("#", "");
// //   const bigint = parseInt(m, 16);
// //   if (isNaN(bigint)) return null;
// //   return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
// // }
// // function lightTint(
// //   rgb: [number, number, number],
// //   t = 0.08,
// // ): [number, number, number] {
// //   return rgb.map((c) => Math.round(255 - t * (255 - c))) as [
// //     number,
// //     number,
// //     number,
// //   ];
// // }
// // function darkenTint(
// //   rgb: [number, number, number],
// //   t = 0.2,
// // ): [number, number, number] {
// //   return rgb.map((c) => Math.round(c * (1 - t))) as [number, number, number];
// // }

// // async function fetchImageAsDataUrl(
// //   url?: string | null,
// // ): Promise<{ dataUrl: string; format: string } | null> {
// //   if (!url) return null;
// //   try {
// //     const res = await fetch(url);
// //     if (!res.ok) return null;
// //     const arrayBuffer = await res.arrayBuffer();
// //     const base64 = Buffer.from(arrayBuffer).toString("base64");
// //     const contentType = res.headers.get("content-type") || "image/png";
// //     const format = contentType.includes("png")
// //       ? "PNG"
// //       : contentType.includes("webp")
// //         ? "WEBP"
// //         : "JPEG";
// //     return { dataUrl: `data:${contentType};base64,${base64}`, format };
// //   } catch (err) {
// //     console.warn("[Cash Drawer PDF] Logo could not be loaded", err);
// //     return null;
// //   }
// // }

// // function truncate(doc: jsPDF, text: string, maxWidth: number): string {
// //   let s = String(text);
// //   if (doc.getTextWidth(s) <= maxWidth) return s;
// //   while (s.length > 1 && doc.getTextWidth(s + "…") > maxWidth) {
// //     s = s.slice(0, -1);
// //   }
// //   return s + "…";
// // }

// // const TABLE_HEAD = (dark: [number, number, number]) => ({
// //   fillColor: dark,
// //   textColor: 255,
// //   fontSize: 8.6,
// //   fontStyle: "bold" as const,
// //   valign: "middle" as const,
// // });

// // export interface ExpenseEntry {
// //   time: Date | string;
// //   account: "main" | "petty";
// //   amount: number;
// //   note: string;
// //   performedByName: string;
// // }

// // export interface CashDrawerPdfInput {
// //   tenantName: string;
// //   tenantLogoUrl?: string | null;
// //   tenantColor?: string | null;
// //   dateLabel: string;
// //   branchLabel: string;
// //   openingMain: number | null;
// //   closingMain: number | null;
// //   openingPetty: number | null;
// //   closingPetty: number | null;
// //   cashSalesTotal: number;
// //   // NEW (Phase E) - where today's cash sales actually came from (card
// //   // recharges/reissues, direct sales, party/booking payments). Always
// //   // sums to exactly cashSalesTotal - same ledger rows, grouped one
// //   // level finer. Optional so a caller on an older contract (or a
// //   // zero-cash day) doesn't need to supply it.
// //   cashSalesBySource?: { sourceType: string; label: string; amount: number }[];
// //   expensesFromMain: number;
// //   expensesFromPetty: number;
// //   transferredToPetty: number;
// //   // Store-to-store cash handover (optional so older callers keep working)
// //   handoverSent?: number;
// //   handoverReceived?: number;
// //   handoverReturned?: number;
// //   expenseEntries: ExpenseEntry[];
// //   isClosed: boolean;
// //   varianceMain: number | null;
// //   variancePetty: number | null;
// // }

// // export async function buildCashDrawerPdfBuffer(
// //   input: CashDrawerPdfInput,
// // ): Promise<Buffer> {
// //   const {
// //     tenantName,
// //     tenantLogoUrl,
// //     tenantColor,
// //     dateLabel,
// //     branchLabel,
// //     openingMain,
// //     closingMain,
// //     openingPetty,
// //     closingPetty,
// //     cashSalesTotal,
// //     cashSalesBySource,
// //     expensesFromMain,
// //     expensesFromPetty,
// //     transferredToPetty,
// //     handoverSent = 0,
// //     handoverReceived = 0,
// //     handoverReturned = 0,
// //     expenseEntries,
// //     isClosed,
// //     varianceMain,
// //     variancePetty,
// //   } = input;

// //   const doc = new jsPDF({ unit: "pt", format: "a4" });
// //   const pageWidth = doc.internal.pageSize.getWidth();
// //   const pageHeight = doc.internal.pageSize.getHeight();
// //   const margin = 40;
// //   const contentRight = pageWidth - margin;
// //   const contentWidth = pageWidth - margin * 2;
// //   const inset = 14;

// //   const brand = hexToRgb(tenantColor) || BRAND_DEFAULT;
// //   const brandDark = darkenTint(brand, 0.25);
// //   const CARD_BG = lightTint(brand, 0.07);

// //   const logo = await fetchImageAsDataUrl(tenantLogoUrl);

// //   const decoratePage = () => {
// //     doc.setFillColor(...brand);
// //     doc.rect(0, 0, pageWidth, 6, "F");
// //     doc.setFillColor(...brandDark);
// //     doc.rect(0, 0, pageWidth, 2, "F");
// //   };

// //   let y = 0;
// //   const newPage = () => {
// //     doc.addPage();
// //     decoratePage();
// //     y = margin + 8;
// //   };
// //   const ensureSpace = (needed: number) => {
// //     if (y + needed > pageHeight - PAGE_BOTTOM_SAFE) newPage();
// //   };

// //   const sectionHeading = (text: string, ly: number) => {
// //     doc.setFillColor(...brand);
// //     doc.roundedRect(margin, ly - 12, 4, 15, 1.5, 1.5, "F");
// //     doc.setFontSize(13);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...INK);
// //     doc.text(text, margin + 12, ly);
// //     doc.setFont(undefined as any, "normal");
// //     return ly + 23;
// //   };

// //   // FIXED - genuinely the same CARD_H/MAX_PER_ROW/gap constants and
// //   // equal-width-column math eodPdfServer.ts uses for its stat cards,
// //   // so every row of cards here lines up pixel-for-pixel the same way
// //   // the EOD report's cards do - same card height, same gap, same
// //   // left-accent-bar treatment, same label/value/sub typography.
// //   const CARD_H = 64;
// //   const ROW_GAP = 10;
// //   const GAP = 8;

// //   const drawStatCard = (
// //     x: number,
// //     cardY: number,
// //     w: number,
// //     item: {
// //       label: string;
// //       value: string;
// //       sub?: string;
// //       color?: [number, number, number];
// //     },
// //   ) => {
// //     const { label, value, sub, color } = item;
// //     doc.setFillColor(...CARD_BG);
// //     doc.roundedRect(x, cardY, w, CARD_H, 7, 7, "F");
// //     doc.setFillColor(...(color || brand));
// //     doc.roundedRect(x, cardY, 4, CARD_H, 2, 2, "F");

// //     const textX = x + inset;
// //     const textW = w - inset - 10;
// //     doc.setFontSize(7.6);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text(truncate(doc, label.toUpperCase(), textW), textX, cardY + 18);
// //     doc.setFontSize(15.5);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...(color || INK));
// //     doc.text(truncate(doc, value, textW), textX, cardY + 39);
// //     if (sub) {
// //       doc.setFontSize(7.6);
// //       doc.setFont(undefined as any, "bold");
// //       doc.setTextColor(...MUTED);
// //       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
// //     }
// //   };

// //   // Equal-width row for however many cards are passed - genuinely
// //   // the same approach as eodPdfServer.ts's drawStatRow, just without
// //   // its MAX_PER_ROW=3 wrap (this report never needs more than 4
// //   // cards in a row, and 4 equal columns still read cleanly at A4
// //   // width).
// //   const drawStatRow = (startY: number, items: any[]) => {
// //     const w = (contentWidth - GAP * (items.length - 1)) / items.length;
// //     items.forEach((it, idx) =>
// //       drawStatCard(margin + idx * (w + GAP), startY, w, it),
// //     );
// //     return startY + CARD_H + ROW_GAP;
// //   };

// //   /* ── Header ─────────────────────────────────────────────── */
// //   decoratePage();
// //   y = 52;
// //   const logoSize = 44;
// //   if (logo) {
// //     try {
// //       doc.setFillColor(...CARD_BG);
// //       doc.roundedRect(margin - 4, 18, logoSize + 8, logoSize + 8, 8, 8, "F");
// //       doc.addImage(logo.dataUrl, logo.format, margin, 22, logoSize, logoSize);
// //     } catch {}
// //   } else {
// //     const initial = (tenantName || "G").trim()[0]?.toUpperCase() || "G";
// //     doc.setFillColor(...brand);
// //     doc.circle(margin + logoSize / 2, 22 + logoSize / 2, logoSize / 2, "F");
// //     doc.setFontSize(21);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(255, 255, 255);
// //     doc.text(initial, margin + logoSize / 2, 22 + logoSize / 2 + 7.5, {
// //       align: "center",
// //     });
// //     doc.setFont(undefined as any, "normal");
// //   }

// //   const titleX = margin + logoSize + 16;
// //   doc.setFontSize(19);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...INK);
// //   doc.text(truncate(doc, tenantName || "GameOn India", 260), titleX, y - 12);
// //   doc.setFontSize(10.5);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...brand);
// //   doc.text("Cash Drawer Daily Report", titleX, y + 5);

// //   const branchText = branchLabel || "Branch";
// //   doc.setFontSize(9);
// //   doc.setFont(undefined as any, "bold");
// //   const pillW = doc.getTextWidth(branchText) + 22;
// //   doc.setFillColor(...brand);
// //   doc.roundedRect(contentRight - pillW, 26, pillW, 19, 9.5, 9.5, "F");
// //   doc.setTextColor(255, 255, 255);
// //   doc.text(branchText, contentRight - pillW / 2, 39, { align: "center" });

// //   doc.setFontSize(8.8);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...MUTED);
// //   doc.text(dateLabel, contentRight, 58, { align: "right" });

// //   y = 88;
// //   doc.setDrawColor(...HAIRLINE);
// //   doc.setLineWidth(0.6);
// //   doc.line(margin, y, contentRight, y);
// //   y += 20;

// //   // Status pill
// //   const statusColor = isClosed ? SUCCESS : WARNING;
// //   const statusText = isClosed ? "Day Closed & Reconciled" : "Not Yet Closed";
// //   doc.setFillColor(...lightTint(statusColor, 0.1));
// //   doc.roundedRect(margin, y, contentWidth, 24, 6, 6, "F");
// //   doc.setFillColor(...statusColor);
// //   doc.circle(margin + 16, y + 12, 4, "F");
// //   doc.setFontSize(9.5);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...statusColor);
// //   doc.text(statusText, margin + 26, y + 15.5);
// //   y += 38;

// //   /* ── Main Cash — genuinely 2 even rows of cards, matching EOD ── */
// //   y = sectionHeading("Main Cash", y);
// //   y = drawStatRow(y, [
// //     { label: "Opening", value: rsAmount(openingMain), color: INK },
// //     { label: "Cash Sales", value: rsAmount(cashSalesTotal), color: SUCCESS },
// //     {
// //       label: "Expenses",
// //       value: `- ${rsAmount(expensesFromMain)}`,
// //       color: DANGER,
// //     },
// //     {
// //       label: "To Petty",
// //       value: `- ${rsAmount(transferredToPetty)}`,
// //       color: WARNING,
// //     },
// //   ]);
// //   if (handoverSent > 0 || handoverReceived > 0 || handoverReturned > 0) {
// //     y = drawStatRow(y, [
// //       ...(handoverSent > 0
// //         ? [
// //             {
// //               label: "Cash Sent (Handover)",
// //               value: `- ${rsAmount(handoverSent)}`,
// //               color: DANGER,
// //             },
// //           ]
// //         : []),
// //       ...(handoverReceived > 0
// //         ? [
// //             {
// //               label: "Cash Received (Handover)",
// //               value: `+ ${rsAmount(handoverReceived)}`,
// //               color: SUCCESS,
// //             },
// //           ]
// //         : []),
// //       ...(handoverReturned > 0
// //         ? [
// //             {
// //               label: "Handover Returned",
// //               value: `+ ${rsAmount(handoverReturned)}`,
// //               color: SUCCESS,
// //             },
// //           ]
// //         : []),
// //     ]);
// //   }
// //   y = drawStatRow(y, [
// //     {
// //       label: "Closing Balance (Main)",
// //       value: rsAmount(closingMain),
// //       color: brand,
// //       sub:
// //         isClosed && varianceMain != null && Math.abs(varianceMain) >= 0.01
// //           ? `Variance: ${varianceMain > 0 ? "+" : ""}${rsAmount(varianceMain)}`
// //           : isClosed
// //             ? "Counted matched exactly"
// //             : "Not yet closed",
// //     },
// //   ]);
// //   y += 14;

// //   /* ── NEW (Phase E) - Cash Sales by source. "Cash Sales" above is
// //      one lump figure; this breaks it down by WHERE it actually came
// //      from - card recharges/reissues, direct sales, or party/booking
// //      payments - all three of which feed the same drawer since Phase
// //      B. The three rows always sum to exactly the Cash Sales figure
// //      above (same ledger rows, grouped one level finer), so this is
// //      new visibility, not a second, possibly-disagreeing total. Shown
// //      only when there's more than one source today - a branch that
// //      only ever takes card recharges in cash gains nothing from a
// //      one-row "breakdown" repeating the same number. ──────────── */
// //   if (cashSalesBySource && cashSalesBySource.length > 1) {
// //     ensureSpace(24 + cashSalesBySource.length * 20 + 14);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Cash Sales — by Source", "Amount"]],
// //       body: [
// //         ...cashSalesBySource.map((s) => [s.label, rsAmount(s.amount)]),
// //         [
// //           { content: "Total", styles: { fontStyle: "bold" } },
// //           rsAmount(cashSalesTotal),
// //         ],
// //       ],
// //       theme: "plain",
// //       styles: {
// //         fontSize: 8.4,
// //         cellPadding: { top: 5, bottom: 5, left: 10, right: 10 },
// //         textColor: MUTED,
// //       },
// //       headStyles: { ...TABLE_HEAD(brand), fontSize: 8 },
// //       columnStyles: { 1: { halign: "right", textColor: INK } },
// //       didParseCell: (d) => {
// //         if (d.row.index === cashSalesBySource.length) {
// //           d.cell.styles.fontStyle = "bold";
// //           d.cell.styles.textColor = INK;
// //           d.cell.styles.fillColor = CARD_BG;
// //         }
// //       },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 16;
// //   }

// //   /* ── Petty Cash — genuinely same alignment language ──────── */
// //   y = sectionHeading("Petty Cash", y);
// //   y = drawStatRow(y, [
// //     { label: "Opening", value: rsAmount(openingPetty), color: INK },
// //     {
// //       label: "Received from Main",
// //       value: `+ ${rsAmount(transferredToPetty)}`,
// //       color: SUCCESS,
// //     },
// //     {
// //       label: "Expenses",
// //       value: `- ${rsAmount(expensesFromPetty)}`,
// //       color: DANGER,
// //     },
// //   ]);
// //   y = drawStatRow(y, [
// //     {
// //       label: "Closing Balance (Petty)",
// //       value: rsAmount(closingPetty),
// //       color: brand,
// //       sub:
// //         isClosed && variancePetty != null && Math.abs(variancePetty) >= 0.01
// //           ? `Variance: ${variancePetty > 0 ? "+" : ""}${rsAmount(variancePetty)}`
// //           : isClosed
// //             ? "Counted matched exactly"
// //             : "Not yet closed",
// //     },
// //   ]);
// //   y += 18;

// //   /* ── Itemized Expenses — the actual ask ───────────────────── */
// //   ensureSpace(80);
// //   if (expenseEntries.length > 0) {
// //     y = sectionHeading(`Today's Expenses (${expenseEntries.length})`, y);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Time", "Account", "Reason", "By", "Amount"]],
// //       body: [
// //         ...expenseEntries.map((e) => [
// //           new Date(e.time).toLocaleTimeString("en-IN", {
// //             hour: "2-digit",
// //             minute: "2-digit",
// //             timeZone: "Asia/Kolkata",
// //           }),
// //           e.account === "main" ? "Main" : "Petty",
// //           e.note,
// //           e.performedByName,
// //           rsAmount(e.amount),
// //         ]),
// //         [
// //           { content: "Total", colSpan: 4 },
// //           rsAmount(expensesFromMain + expensesFromPetty),
// //         ],
// //       ],
// //       theme: "striped",
// //       // FIXED - genuinely explicit fixed column widths now (instead
// //       // of autoTable's default auto-sizing, which could squeeze or
// //       // stretch columns unevenly depending on content length) - Time
// //       // and Account stay narrow and left-aligned, Reason/By share the
// //       // remaining space, Amount is a fixed right-aligned column -
// //       // exactly the predictable, EOD-style table alignment asked for.
// //       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
// //       headStyles: TABLE_HEAD(brand),
// //       columnStyles: {
// //         0: { cellWidth: 55 },
// //         1: { cellWidth: 50 },
// //         2: { cellWidth: "auto" },
// //         3: { cellWidth: 80 },
// //         4: { cellWidth: 75, halign: "right" },
// //       },
// //       didParseCell: (d) => {
// //         const rawRow = d.row.raw as any[];
// //         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
// //           d.cell.styles.fontStyle = "bold";
// //           d.cell.styles.fillColor = CARD_BG;
// //         }
// //       },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 20;
// //   } else {
// //     ensureSpace(50);
// //     doc.setFillColor(...CARD_BG);
// //     doc.roundedRect(margin, y, contentWidth, 34, 7, 7, "F");
// //     doc.setFontSize(9.5);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text("No expenses recorded today.", margin + inset, y + 21);
// //     doc.setFont(undefined as any, "normal");
// //     y += 50;
// //   }

// //   /* ── Footer ───────────────────────────────────────────────── */
// //   const pageCount = (doc.internal as any).getNumberOfPages();
// //   for (let p = 1; p <= pageCount; p++) {
// //     doc.setPage(p);
// //     doc.setDrawColor(...HAIRLINE);
// //     doc.setLineWidth(0.6);
// //     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
// //     doc.setFontSize(7.8);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text(
// //       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "Branch"}`,
// //       margin,
// //       pageHeight - 26,
// //     );
// //     doc.setFontSize(9);
// //     doc.setTextColor(...INK);
// //     doc.text(`Page ${p} of ${pageCount}`, contentRight, pageHeight - 26, {
// //       align: "right",
// //     });
// //   }

// //   const arrayBuffer = doc.output("arraybuffer");
// //   return Buffer.from(arrayBuffer);
// // }

// // import jsPDF from "jspdf";
// // import autoTable from "jspdf-autotable";

// // function plainAmount(v: number | null): string {
// //   if (v == null) return "—";
// //   return Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// // }
// // function rsAmount(v: number | null): string {
// //   if (v == null) return "—";
// //   return `Rs. ${plainAmount(v)}`;
// // }

// // const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// // const INK: [number, number, number] = [20, 23, 31];
// // const MUTED: [number, number, number] = [78, 84, 98];
// // const HAIRLINE: [number, number, number] = [220, 221, 228];
// // const SUCCESS: [number, number, number] = [15, 138, 66];
// // const DANGER: [number, number, number] = [200, 30, 30];
// // const WARNING: [number, number, number] = [180, 95, 6];
// // const PAGE_BOTTOM_SAFE = 60;

// // function hexToRgb(hex?: string | null): [number, number, number] | null {
// //   if (!hex) return null;
// //   const m = hex.replace("#", "");
// //   const bigint = parseInt(m, 16);
// //   if (isNaN(bigint)) return null;
// //   return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
// // }
// // function lightTint(
// //   rgb: [number, number, number],
// //   t = 0.08,
// // ): [number, number, number] {
// //   return rgb.map((c) => Math.round(255 - t * (255 - c))) as [
// //     number,
// //     number,
// //     number,
// //   ];
// // }
// // function darkenTint(
// //   rgb: [number, number, number],
// //   t = 0.2,
// // ): [number, number, number] {
// //   return rgb.map((c) => Math.round(c * (1 - t))) as [number, number, number];
// // }

// // async function fetchImageAsDataUrl(
// //   url?: string | null,
// // ): Promise<{ dataUrl: string; format: string } | null> {
// //   if (!url) return null;
// //   try {
// //     const res = await fetch(url);
// //     if (!res.ok) return null;
// //     const arrayBuffer = await res.arrayBuffer();
// //     const base64 = Buffer.from(arrayBuffer).toString("base64");
// //     const contentType = res.headers.get("content-type") || "image/png";
// //     const format = contentType.includes("png")
// //       ? "PNG"
// //       : contentType.includes("webp")
// //         ? "WEBP"
// //         : "JPEG";
// //     return { dataUrl: `data:${contentType};base64,${base64}`, format };
// //   } catch (err) {
// //     console.warn("[Cash Drawer PDF] Logo could not be loaded", err);
// //     return null;
// //   }
// // }

// // function truncate(doc: jsPDF, text: string, maxWidth: number): string {
// //   let s = String(text);
// //   if (doc.getTextWidth(s) <= maxWidth) return s;
// //   while (s.length > 1 && doc.getTextWidth(s + "…") > maxWidth) {
// //     s = s.slice(0, -1);
// //   }
// //   return s + "…";
// // }

// // const TABLE_HEAD = (dark: [number, number, number]) => ({
// //   fillColor: dark,
// //   textColor: 255,
// //   fontSize: 8.6,
// //   fontStyle: "bold" as const,
// //   valign: "middle" as const,
// // });

// // export interface ExpenseEntry {
// //   time: Date | string;
// //   account: "main" | "petty";
// //   amount: number;
// //   note: string;
// //   performedByName: string;
// // }

// // export interface CashDrawerPdfInput {
// //   tenantName: string;
// //   tenantLogoUrl?: string | null;
// //   tenantColor?: string | null;
// //   dateLabel: string;
// //   branchLabel: string;
// //   openingMain: number | null;
// //   closingMain: number | null;
// //   openingPetty: number | null;
// //   closingPetty: number | null;
// //   cashSalesTotal: number;
// //   // NEW (Phase E) - where today's cash sales actually came from (card
// //   // recharges/reissues, direct sales, party/booking payments). Always
// //   // sums to exactly cashSalesTotal - same ledger rows, grouped one
// //   // level finer. Optional so a caller on an older contract (or a
// //   // zero-cash day) doesn't need to supply it.
// //   cashSalesBySource?: { sourceType: string; label: string; amount: number }[];
// //   expensesFromMain: number;
// //   expensesFromPetty: number;
// //   transferredToPetty: number;
// //   expenseEntries: ExpenseEntry[];
// //   isClosed: boolean;
// //   varianceMain: number | null;
// //   variancePetty: number | null;
// // }

// // export async function buildCashDrawerPdfBuffer(
// //   input: CashDrawerPdfInput,
// // ): Promise<Buffer> {
// //   const {
// //     tenantName,
// //     tenantLogoUrl,
// //     tenantColor,
// //     dateLabel,
// //     branchLabel,
// //     openingMain,
// //     closingMain,
// //     openingPetty,
// //     closingPetty,
// //     cashSalesTotal,
// //     cashSalesBySource,
// //     expensesFromMain,
// //     expensesFromPetty,
// //     transferredToPetty,
// //     expenseEntries,
// //     isClosed,
// //     varianceMain,
// //     variancePetty,
// //   } = input;

// //   const doc = new jsPDF({ unit: "pt", format: "a4" });
// //   const pageWidth = doc.internal.pageSize.getWidth();
// //   const pageHeight = doc.internal.pageSize.getHeight();
// //   const margin = 40;
// //   const contentRight = pageWidth - margin;
// //   const contentWidth = pageWidth - margin * 2;
// //   const inset = 14;

// //   const brand = hexToRgb(tenantColor) || BRAND_DEFAULT;
// //   const brandDark = darkenTint(brand, 0.25);
// //   const CARD_BG = lightTint(brand, 0.07);

// //   const logo = await fetchImageAsDataUrl(tenantLogoUrl);

// //   const decoratePage = () => {
// //     doc.setFillColor(...brand);
// //     doc.rect(0, 0, pageWidth, 6, "F");
// //     doc.setFillColor(...brandDark);
// //     doc.rect(0, 0, pageWidth, 2, "F");
// //   };

// //   let y = 0;
// //   const newPage = () => {
// //     doc.addPage();
// //     decoratePage();
// //     y = margin + 8;
// //   };
// //   const ensureSpace = (needed: number) => {
// //     if (y + needed > pageHeight - PAGE_BOTTOM_SAFE) newPage();
// //   };

// //   const sectionHeading = (text: string, ly: number) => {
// //     doc.setFillColor(...brand);
// //     doc.roundedRect(margin, ly - 12, 4, 15, 1.5, 1.5, "F");
// //     doc.setFontSize(13);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...INK);
// //     doc.text(text, margin + 12, ly);
// //     doc.setFont(undefined as any, "normal");
// //     return ly + 23;
// //   };

// //   // FIXED - genuinely the same CARD_H/MAX_PER_ROW/gap constants and
// //   // equal-width-column math eodPdfServer.ts uses for its stat cards,
// //   // so every row of cards here lines up pixel-for-pixel the same way
// //   // the EOD report's cards do - same card height, same gap, same
// //   // left-accent-bar treatment, same label/value/sub typography.
// //   const CARD_H = 64;
// //   const ROW_GAP = 10;
// //   const GAP = 8;

// //   const drawStatCard = (
// //     x: number,
// //     cardY: number,
// //     w: number,
// //     item: {
// //       label: string;
// //       value: string;
// //       sub?: string;
// //       color?: [number, number, number];
// //     },
// //   ) => {
// //     const { label, value, sub, color } = item;
// //     doc.setFillColor(...CARD_BG);
// //     doc.roundedRect(x, cardY, w, CARD_H, 7, 7, "F");
// //     doc.setFillColor(...(color || brand));
// //     doc.roundedRect(x, cardY, 4, CARD_H, 2, 2, "F");

// //     const textX = x + inset;
// //     const textW = w - inset - 10;
// //     doc.setFontSize(7.6);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text(truncate(doc, label.toUpperCase(), textW), textX, cardY + 18);
// //     doc.setFontSize(15.5);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...(color || INK));
// //     doc.text(truncate(doc, value, textW), textX, cardY + 39);
// //     if (sub) {
// //       doc.setFontSize(7.6);
// //       doc.setFont(undefined as any, "bold");
// //       doc.setTextColor(...MUTED);
// //       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
// //     }
// //   };

// //   // Equal-width row for however many cards are passed - genuinely
// //   // the same approach as eodPdfServer.ts's drawStatRow, just without
// //   // its MAX_PER_ROW=3 wrap (this report never needs more than 4
// //   // cards in a row, and 4 equal columns still read cleanly at A4
// //   // width).
// //   const drawStatRow = (startY: number, items: any[]) => {
// //     const w = (contentWidth - GAP * (items.length - 1)) / items.length;
// //     items.forEach((it, idx) =>
// //       drawStatCard(margin + idx * (w + GAP), startY, w, it),
// //     );
// //     return startY + CARD_H + ROW_GAP;
// //   };

// //   /* ── Header ─────────────────────────────────────────────── */
// //   decoratePage();
// //   y = 52;
// //   const logoSize = 44;
// //   if (logo) {
// //     try {
// //       doc.setFillColor(...CARD_BG);
// //       doc.roundedRect(margin - 4, 18, logoSize + 8, logoSize + 8, 8, 8, "F");
// //       doc.addImage(logo.dataUrl, logo.format, margin, 22, logoSize, logoSize);
// //     } catch {}
// //   } else {
// //     const initial = (tenantName || "G").trim()[0]?.toUpperCase() || "G";
// //     doc.setFillColor(...brand);
// //     doc.circle(margin + logoSize / 2, 22 + logoSize / 2, logoSize / 2, "F");
// //     doc.setFontSize(21);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(255, 255, 255);
// //     doc.text(initial, margin + logoSize / 2, 22 + logoSize / 2 + 7.5, {
// //       align: "center",
// //     });
// //     doc.setFont(undefined as any, "normal");
// //   }

// //   const titleX = margin + logoSize + 16;
// //   doc.setFontSize(19);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...INK);
// //   doc.text(truncate(doc, tenantName || "GameOn India", 260), titleX, y - 12);
// //   doc.setFontSize(10.5);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...brand);
// //   doc.text("Cash Drawer Daily Report", titleX, y + 5);

// //   const branchText = branchLabel || "Branch";
// //   doc.setFontSize(9);
// //   doc.setFont(undefined as any, "bold");
// //   const pillW = doc.getTextWidth(branchText) + 22;
// //   doc.setFillColor(...brand);
// //   doc.roundedRect(contentRight - pillW, 26, pillW, 19, 9.5, 9.5, "F");
// //   doc.setTextColor(255, 255, 255);
// //   doc.text(branchText, contentRight - pillW / 2, 39, { align: "center" });

// //   doc.setFontSize(8.8);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...MUTED);
// //   doc.text(dateLabel, contentRight, 58, { align: "right" });

// //   y = 88;
// //   doc.setDrawColor(...HAIRLINE);
// //   doc.setLineWidth(0.6);
// //   doc.line(margin, y, contentRight, y);
// //   y += 20;

// //   // Status pill
// //   const statusColor = isClosed ? SUCCESS : WARNING;
// //   const statusText = isClosed ? "Day Closed & Reconciled" : "Not Yet Closed";
// //   doc.setFillColor(...lightTint(statusColor, 0.1));
// //   doc.roundedRect(margin, y, contentWidth, 24, 6, 6, "F");
// //   doc.setFillColor(...statusColor);
// //   doc.circle(margin + 16, y + 12, 4, "F");
// //   doc.setFontSize(9.5);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...statusColor);
// //   doc.text(statusText, margin + 26, y + 15.5);
// //   y += 38;

// //   /* ── Main Cash — genuinely 2 even rows of cards, matching EOD ── */
// //   y = sectionHeading("Main Cash", y);
// //   y = drawStatRow(y, [
// //     { label: "Opening", value: rsAmount(openingMain), color: INK },
// //     { label: "Cash Sales", value: rsAmount(cashSalesTotal), color: SUCCESS },
// //     {
// //       label: "Expenses",
// //       value: `- ${rsAmount(expensesFromMain)}`,
// //       color: DANGER,
// //     },
// //     {
// //       label: "To Petty",
// //       value: `- ${rsAmount(transferredToPetty)}`,
// //       color: WARNING,
// //     },
// //   ]);
// //   y = drawStatRow(y, [
// //     {
// //       label: "Closing Balance (Main)",
// //       value: rsAmount(closingMain),
// //       color: brand,
// //       sub:
// //         isClosed && varianceMain != null && Math.abs(varianceMain) >= 0.01
// //           ? `Variance: ${varianceMain > 0 ? "+" : ""}${rsAmount(varianceMain)}`
// //           : isClosed
// //             ? "Counted matched exactly"
// //             : "Not yet closed",
// //     },
// //   ]);
// //   y += 14;

// //   /* ── NEW (Phase E) - Cash Sales by source. "Cash Sales" above is
// //      one lump figure; this breaks it down by WHERE it actually came
// //      from - card recharges/reissues, direct sales, or party/booking
// //      payments - all three of which feed the same drawer since Phase
// //      B. The three rows always sum to exactly the Cash Sales figure
// //      above (same ledger rows, grouped one level finer), so this is
// //      new visibility, not a second, possibly-disagreeing total. Shown
// //      only when there's more than one source today - a branch that
// //      only ever takes card recharges in cash gains nothing from a
// //      one-row "breakdown" repeating the same number. ──────────── */
// //   if (cashSalesBySource && cashSalesBySource.length > 1) {
// //     ensureSpace(24 + cashSalesBySource.length * 20 + 14);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Cash Sales — by Source", "Amount"]],
// //       body: [
// //         ...cashSalesBySource.map((s) => [s.label, rsAmount(s.amount)]),
// //         [
// //           { content: "Total", styles: { fontStyle: "bold" } },
// //           rsAmount(cashSalesTotal),
// //         ],
// //       ],
// //       theme: "plain",
// //       styles: {
// //         fontSize: 8.4,
// //         cellPadding: { top: 5, bottom: 5, left: 10, right: 10 },
// //         textColor: MUTED,
// //       },
// //       headStyles: { ...TABLE_HEAD(brand), fontSize: 8 },
// //       columnStyles: { 1: { halign: "right", textColor: INK } },
// //       didParseCell: (d) => {
// //         if (d.row.index === cashSalesBySource.length) {
// //           d.cell.styles.fontStyle = "bold";
// //           d.cell.styles.textColor = INK;
// //           d.cell.styles.fillColor = CARD_BG;
// //         }
// //       },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 16;
// //   }

// //   /* ── Petty Cash — genuinely same alignment language ──────── */
// //   y = sectionHeading("Petty Cash", y);
// //   y = drawStatRow(y, [
// //     { label: "Opening", value: rsAmount(openingPetty), color: INK },
// //     {
// //       label: "Received from Main",
// //       value: `+ ${rsAmount(transferredToPetty)}`,
// //       color: SUCCESS,
// //     },
// //     {
// //       label: "Expenses",
// //       value: `- ${rsAmount(expensesFromPetty)}`,
// //       color: DANGER,
// //     },
// //   ]);
// //   y = drawStatRow(y, [
// //     {
// //       label: "Closing Balance (Petty)",
// //       value: rsAmount(closingPetty),
// //       color: brand,
// //       sub:
// //         isClosed && variancePetty != null && Math.abs(variancePetty) >= 0.01
// //           ? `Variance: ${variancePetty > 0 ? "+" : ""}${rsAmount(variancePetty)}`
// //           : isClosed
// //             ? "Counted matched exactly"
// //             : "Not yet closed",
// //     },
// //   ]);
// //   y += 18;

// //   /* ── Itemized Expenses — the actual ask ───────────────────── */
// //   ensureSpace(80);
// //   if (expenseEntries.length > 0) {
// //     y = sectionHeading(`Today's Expenses (${expenseEntries.length})`, y);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Time", "Account", "Reason", "By", "Amount"]],
// //       body: [
// //         ...expenseEntries.map((e) => [
// //           new Date(e.time).toLocaleTimeString("en-IN", {
// //             hour: "2-digit",
// //             minute: "2-digit",
// //             timeZone: "Asia/Kolkata",
// //           }),
// //           e.account === "main" ? "Main" : "Petty",
// //           e.note,
// //           e.performedByName,
// //           rsAmount(e.amount),
// //         ]),
// //         [
// //           { content: "Total", colSpan: 4 },
// //           rsAmount(expensesFromMain + expensesFromPetty),
// //         ],
// //       ],
// //       theme: "striped",
// //       // FIXED - genuinely explicit fixed column widths now (instead
// //       // of autoTable's default auto-sizing, which could squeeze or
// //       // stretch columns unevenly depending on content length) - Time
// //       // and Account stay narrow and left-aligned, Reason/By share the
// //       // remaining space, Amount is a fixed right-aligned column -
// //       // exactly the predictable, EOD-style table alignment asked for.
// //       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
// //       headStyles: TABLE_HEAD(brand),
// //       columnStyles: {
// //         0: { cellWidth: 55 },
// //         1: { cellWidth: 50 },
// //         2: { cellWidth: "auto" },
// //         3: { cellWidth: 80 },
// //         4: { cellWidth: 75, halign: "right" },
// //       },
// //       didParseCell: (d) => {
// //         const rawRow = d.row.raw as any[];
// //         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
// //           d.cell.styles.fontStyle = "bold";
// //           d.cell.styles.fillColor = CARD_BG;
// //         }
// //       },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 20;
// //   } else {
// //     ensureSpace(50);
// //     doc.setFillColor(...CARD_BG);
// //     doc.roundedRect(margin, y, contentWidth, 34, 7, 7, "F");
// //     doc.setFontSize(9.5);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text("No expenses recorded today.", margin + inset, y + 21);
// //     doc.setFont(undefined as any, "normal");
// //     y += 50;
// //   }

// //   /* ── Footer ───────────────────────────────────────────────── */
// //   const pageCount = (doc.internal as any).getNumberOfPages();
// //   for (let p = 1; p <= pageCount; p++) {
// //     doc.setPage(p);
// //     doc.setDrawColor(...HAIRLINE);
// //     doc.setLineWidth(0.6);
// //     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
// //     doc.setFontSize(7.8);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text(
// //       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "Branch"}`,
// //       margin,
// //       pageHeight - 26,
// //     );
// //     doc.setFontSize(9);
// //     doc.setTextColor(...INK);
// //     doc.text(`Page ${p} of ${pageCount}`, contentRight, pageHeight - 26, {
// //       align: "right",
// //     });
// //   }

// //   const arrayBuffer = doc.output("arraybuffer");
// //   return Buffer.from(arrayBuffer);
// // }

// import jsPDF from "jspdf";
// import autoTable from "jspdf-autotable";

// function plainAmount(v: number | null): string {
//   if (v == null) return "—";
//   return Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// }
// function rsAmount(v: number | null): string {
//   if (v == null) return "—";
//   return `Rs. ${plainAmount(v)}`;
// }

// const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// const INK: [number, number, number] = [20, 23, 31];
// const MUTED: [number, number, number] = [78, 84, 98];
// const HAIRLINE: [number, number, number] = [220, 221, 228];
// const SUCCESS: [number, number, number] = [15, 138, 66];
// const DANGER: [number, number, number] = [200, 30, 30];
// const WARNING: [number, number, number] = [180, 95, 6];
// const PAGE_BOTTOM_SAFE = 60;

// function hexToRgb(hex?: string | null): [number, number, number] | null {
//   if (!hex) return null;
//   const m = hex.replace("#", "");
//   const bigint = parseInt(m, 16);
//   if (isNaN(bigint)) return null;
//   return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
// }
// function lightTint(
//   rgb: [number, number, number],
//   t = 0.08,
// ): [number, number, number] {
//   return rgb.map((c) => Math.round(255 - t * (255 - c))) as [
//     number,
//     number,
//     number,
//   ];
// }
// function darkenTint(
//   rgb: [number, number, number],
//   t = 0.2,
// ): [number, number, number] {
//   return rgb.map((c) => Math.round(c * (1 - t))) as [number, number, number];
// }

// async function fetchImageAsDataUrl(
//   url?: string | null,
// ): Promise<{ dataUrl: string; format: string } | null> {
//   if (!url) return null;
//   try {
//     const res = await fetch(url);
//     if (!res.ok) return null;
//     const arrayBuffer = await res.arrayBuffer();
//     const base64 = Buffer.from(arrayBuffer).toString("base64");
//     const contentType = res.headers.get("content-type") || "image/png";
//     const format = contentType.includes("png")
//       ? "PNG"
//       : contentType.includes("webp")
//         ? "WEBP"
//         : "JPEG";
//     return { dataUrl: `data:${contentType};base64,${base64}`, format };
//   } catch (err) {
//     console.warn("[Cash Drawer PDF] Logo could not be loaded", err);
//     return null;
//   }
// }

// function truncate(doc: jsPDF, text: string, maxWidth: number): string {
//   let s = String(text);
//   if (doc.getTextWidth(s) <= maxWidth) return s;
//   while (s.length > 1 && doc.getTextWidth(s + "…") > maxWidth) {
//     s = s.slice(0, -1);
//   }
//   return s + "…";
// }

// const TABLE_HEAD = (dark: [number, number, number]) => ({
//   fillColor: dark,
//   textColor: 255,
//   fontSize: 8.6,
//   fontStyle: "bold" as const,
//   valign: "middle" as const,
// });

// export interface ExpenseEntry {
//   time: Date | string;
//   account: "main" | "petty";
//   amount: number;
//   note: string;
//   performedByName: string;
//   // NEW - set only for an edited expense.
//   edit?: {
//     count: number;
//     editorName: string | null;
//     editedAt: Date | string | null;
//     remarks: string | null;
//     wasAmount: number | null;
//     changes: string[];
//   } | null;
// }

// export interface CashDrawerPdfInput {
//   tenantName: string;
//   tenantLogoUrl?: string | null;
//   tenantColor?: string | null;
//   dateLabel: string;
//   branchLabel: string;
//   openingMain: number | null;
//   closingMain: number | null;
//   openingPetty: number | null;
//   closingPetty: number | null;
//   cashSalesTotal: number;
//   // NEW (Phase E) - where today's cash sales actually came from (card
//   // recharges/reissues, direct sales, party/booking payments). Always
//   // sums to exactly cashSalesTotal - same ledger rows, grouped one
//   // level finer. Optional so a caller on an older contract (or a
//   // zero-cash day) doesn't need to supply it.
//   cashSalesBySource?: { sourceType: string; label: string; amount: number }[];
//   expensesFromMain: number;
//   expensesFromPetty: number;
//   transferredToPetty: number;
//   // Store-to-store cash handover (optional so older callers keep working)
//   handoverSent?: number;
//   handoverReceived?: number;
//   handoverReturned?: number;
//   expenseEntries: ExpenseEntry[];
//   isClosed: boolean;
//   varianceMain: number | null;
//   variancePetty: number | null;
// }

// export async function buildCashDrawerPdfBuffer(
//   input: CashDrawerPdfInput,
// ): Promise<Buffer> {
//   const {
//     tenantName,
//     tenantLogoUrl,
//     tenantColor,
//     dateLabel,
//     branchLabel,
//     openingMain,
//     closingMain,
//     openingPetty,
//     closingPetty,
//     cashSalesTotal,
//     cashSalesBySource,
//     expensesFromMain,
//     expensesFromPetty,
//     transferredToPetty,
//     handoverSent = 0,
//     handoverReceived = 0,
//     handoverReturned = 0,
//     expenseEntries,
//     isClosed,
//     varianceMain,
//     variancePetty,
//   } = input;

//   const doc = new jsPDF({ unit: "pt", format: "a4" });
//   const pageWidth = doc.internal.pageSize.getWidth();
//   const pageHeight = doc.internal.pageSize.getHeight();
//   const margin = 40;
//   const contentRight = pageWidth - margin;
//   const contentWidth = pageWidth - margin * 2;
//   const inset = 14;

//   const brand = hexToRgb(tenantColor) || BRAND_DEFAULT;
//   const brandDark = darkenTint(brand, 0.25);
//   const CARD_BG = lightTint(brand, 0.07);

//   const logo = await fetchImageAsDataUrl(tenantLogoUrl);

//   const decoratePage = () => {
//     doc.setFillColor(...brand);
//     doc.rect(0, 0, pageWidth, 6, "F");
//     doc.setFillColor(...brandDark);
//     doc.rect(0, 0, pageWidth, 2, "F");
//   };

//   let y = 0;
//   const newPage = () => {
//     doc.addPage();
//     decoratePage();
//     y = margin + 8;
//   };
//   const ensureSpace = (needed: number) => {
//     if (y + needed > pageHeight - PAGE_BOTTOM_SAFE) newPage();
//   };

//   const sectionHeading = (text: string, ly: number) => {
//     doc.setFillColor(...brand);
//     doc.roundedRect(margin, ly - 12, 4, 15, 1.5, 1.5, "F");
//     doc.setFontSize(13);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...INK);
//     doc.text(text, margin + 12, ly);
//     doc.setFont(undefined as any, "normal");
//     return ly + 23;
//   };

//   // FIXED - genuinely the same CARD_H/MAX_PER_ROW/gap constants and
//   // equal-width-column math eodPdfServer.ts uses for its stat cards,
//   // so every row of cards here lines up pixel-for-pixel the same way
//   // the EOD report's cards do - same card height, same gap, same
//   // left-accent-bar treatment, same label/value/sub typography.
//   const CARD_H = 64;
//   const ROW_GAP = 10;
//   const GAP = 8;

//   const drawStatCard = (
//     x: number,
//     cardY: number,
//     w: number,
//     item: {
//       label: string;
//       value: string;
//       sub?: string;
//       color?: [number, number, number];
//     },
//   ) => {
//     const { label, value, sub, color } = item;
//     doc.setFillColor(...CARD_BG);
//     doc.roundedRect(x, cardY, w, CARD_H, 7, 7, "F");
//     doc.setFillColor(...(color || brand));
//     doc.roundedRect(x, cardY, 4, CARD_H, 2, 2, "F");

//     const textX = x + inset;
//     const textW = w - inset - 10;
//     doc.setFontSize(7.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(truncate(doc, label.toUpperCase(), textW), textX, cardY + 18);
//     doc.setFontSize(15.5);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...(color || INK));
//     doc.text(truncate(doc, value, textW), textX, cardY + 39);
//     if (sub) {
//       doc.setFontSize(7.6);
//       doc.setFont(undefined as any, "bold");
//       doc.setTextColor(...MUTED);
//       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
//     }
//   };

//   // Equal-width row for however many cards are passed - genuinely
//   // the same approach as eodPdfServer.ts's drawStatRow, just without
//   // its MAX_PER_ROW=3 wrap (this report never needs more than 4
//   // cards in a row, and 4 equal columns still read cleanly at A4
//   // width).
//   const drawStatRow = (startY: number, items: any[]) => {
//     const w = (contentWidth - GAP * (items.length - 1)) / items.length;
//     items.forEach((it, idx) =>
//       drawStatCard(margin + idx * (w + GAP), startY, w, it),
//     );
//     return startY + CARD_H + ROW_GAP;
//   };

//   /* ── Header ─────────────────────────────────────────────── */
//   decoratePage();
//   y = 52;
//   const logoSize = 44;
//   if (logo) {
//     try {
//       doc.setFillColor(...CARD_BG);
//       doc.roundedRect(margin - 4, 18, logoSize + 8, logoSize + 8, 8, 8, "F");
//       doc.addImage(logo.dataUrl, logo.format, margin, 22, logoSize, logoSize);
//     } catch {}
//   } else {
//     const initial = (tenantName || "G").trim()[0]?.toUpperCase() || "G";
//     doc.setFillColor(...brand);
//     doc.circle(margin + logoSize / 2, 22 + logoSize / 2, logoSize / 2, "F");
//     doc.setFontSize(21);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(255, 255, 255);
//     doc.text(initial, margin + logoSize / 2, 22 + logoSize / 2 + 7.5, {
//       align: "center",
//     });
//     doc.setFont(undefined as any, "normal");
//   }

//   const titleX = margin + logoSize + 16;
//   doc.setFontSize(19);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...INK);
//   doc.text(truncate(doc, tenantName || "GameOn India", 260), titleX, y - 12);
//   doc.setFontSize(10.5);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...brand);
//   doc.text("Cash Drawer Daily Report", titleX, y + 5);

//   const branchText = branchLabel || "Branch";
//   doc.setFontSize(9);
//   doc.setFont(undefined as any, "bold");
//   const pillW = doc.getTextWidth(branchText) + 22;
//   doc.setFillColor(...brand);
//   doc.roundedRect(contentRight - pillW, 26, pillW, 19, 9.5, 9.5, "F");
//   doc.setTextColor(255, 255, 255);
//   doc.text(branchText, contentRight - pillW / 2, 39, { align: "center" });

//   doc.setFontSize(8.8);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text(dateLabel, contentRight, 58, { align: "right" });

//   y = 88;
//   doc.setDrawColor(...HAIRLINE);
//   doc.setLineWidth(0.6);
//   doc.line(margin, y, contentRight, y);
//   y += 20;

//   // Status pill
//   const statusColor = isClosed ? SUCCESS : WARNING;
//   const statusText = isClosed ? "Day Closed & Reconciled" : "Not Yet Closed";
//   doc.setFillColor(...lightTint(statusColor, 0.1));
//   doc.roundedRect(margin, y, contentWidth, 24, 6, 6, "F");
//   doc.setFillColor(...statusColor);
//   doc.circle(margin + 16, y + 12, 4, "F");
//   doc.setFontSize(9.5);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...statusColor);
//   doc.text(statusText, margin + 26, y + 15.5);
//   y += 38;

//   /* ── Main Cash — genuinely 2 even rows of cards, matching EOD ── */
//   y = sectionHeading("Main Cash", y);
//   y = drawStatRow(y, [
//     { label: "Opening", value: rsAmount(openingMain), color: INK },
//     { label: "Cash Sales", value: rsAmount(cashSalesTotal), color: SUCCESS },
//     {
//       label: "Expenses",
//       value: `- ${rsAmount(expensesFromMain)}`,
//       color: DANGER,
//     },
//     {
//       label: "To Petty",
//       value: `- ${rsAmount(transferredToPetty)}`,
//       color: WARNING,
//     },
//   ]);
//   if (handoverSent > 0 || handoverReceived > 0 || handoverReturned > 0) {
//     y = drawStatRow(y, [
//       ...(handoverSent > 0
//         ? [
//             {
//               label: "Cash Sent (Handover)",
//               value: `- ${rsAmount(handoverSent)}`,
//               color: DANGER,
//             },
//           ]
//         : []),
//       ...(handoverReceived > 0
//         ? [
//             {
//               label: "Cash Received (Handover)",
//               value: `+ ${rsAmount(handoverReceived)}`,
//               color: SUCCESS,
//             },
//           ]
//         : []),
//       ...(handoverReturned > 0
//         ? [
//             {
//               label: "Handover Returned",
//               value: `+ ${rsAmount(handoverReturned)}`,
//               color: SUCCESS,
//             },
//           ]
//         : []),
//     ]);
//   }
//   y = drawStatRow(y, [
//     {
//       label: "Closing Balance (Main)",
//       value: rsAmount(closingMain),
//       color: brand,
//       sub:
//         isClosed && varianceMain != null && Math.abs(varianceMain) >= 0.01
//           ? `Variance: ${varianceMain > 0 ? "+" : ""}${rsAmount(varianceMain)}`
//           : isClosed
//             ? "Counted matched exactly"
//             : "Not yet closed",
//     },
//   ]);
//   y += 14;

//   /* ── NEW (Phase E) - Cash Sales by source. "Cash Sales" above is
//      one lump figure; this breaks it down by WHERE it actually came
//      from - card recharges/reissues, direct sales, or party/booking
//      payments - all three of which feed the same drawer since Phase
//      B. The three rows always sum to exactly the Cash Sales figure
//      above (same ledger rows, grouped one level finer), so this is
//      new visibility, not a second, possibly-disagreeing total. Shown
//      only when there's more than one source today - a branch that
//      only ever takes card recharges in cash gains nothing from a
//      one-row "breakdown" repeating the same number. ──────────── */
//   if (cashSalesBySource && cashSalesBySource.length > 1) {
//     ensureSpace(24 + cashSalesBySource.length * 20 + 14);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Cash Sales — by Source", "Amount"]],
//       body: [
//         ...cashSalesBySource.map((s) => [s.label, rsAmount(s.amount)]),
//         [
//           { content: "Total", styles: { fontStyle: "bold" } },
//           rsAmount(cashSalesTotal),
//         ],
//       ],
//       theme: "plain",
//       styles: {
//         fontSize: 8.4,
//         cellPadding: { top: 5, bottom: 5, left: 10, right: 10 },
//         textColor: MUTED,
//       },
//       headStyles: { ...TABLE_HEAD(brand), fontSize: 8 },
//       columnStyles: { 1: { halign: "right", textColor: INK } },
//       didParseCell: (d) => {
//         if (d.row.index === cashSalesBySource.length) {
//           d.cell.styles.fontStyle = "bold";
//           d.cell.styles.textColor = INK;
//           d.cell.styles.fillColor = CARD_BG;
//         }
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 16;
//   }

//   /* ── Petty Cash — genuinely same alignment language ──────── */
//   y = sectionHeading("Petty Cash", y);
//   y = drawStatRow(y, [
//     { label: "Opening", value: rsAmount(openingPetty), color: INK },
//     {
//       label: "Received from Main",
//       value: `+ ${rsAmount(transferredToPetty)}`,
//       color: SUCCESS,
//     },
//     {
//       label: "Expenses",
//       value: `- ${rsAmount(expensesFromPetty)}`,
//       color: DANGER,
//     },
//   ]);
//   y = drawStatRow(y, [
//     {
//       label: "Closing Balance (Petty)",
//       value: rsAmount(closingPetty),
//       color: brand,
//       sub:
//         isClosed && variancePetty != null && Math.abs(variancePetty) >= 0.01
//           ? `Variance: ${variancePetty > 0 ? "+" : ""}${rsAmount(variancePetty)}`
//           : isClosed
//             ? "Counted matched exactly"
//             : "Not yet closed",
//     },
//   ]);
//   y += 18;

//   /* ── Itemized Expenses — the actual ask ───────────────────── */
//   ensureSpace(80);
//   if (expenseEntries.length > 0) {
//     y = sectionHeading(`Today's Expenses (${expenseEntries.length})`, y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Time", "Account", "Reason", "By", "Amount"]],
//       body: [
//         ...expenseEntries.map((e) => [
//           new Date(e.time).toLocaleTimeString("en-IN", {
//             hour: "2-digit",
//             minute: "2-digit",
//             timeZone: "Asia/Kolkata",
//           }),
//           e.account === "main" ? "Main" : "Petty",
//           // An edited expense is ONE row: the corrected figures, an
//           // [EDITED] tag, and what it was before.
//           e.edit
//             ? `${e.note}  [EDITED]\n${
//                 e.edit.changes.length
//                   ? `Changed - ${e.edit.changes
//                       .join("  |  ")
//                       .replace(/\u2192/g, "->")
//                       .replace(/\u20B9/g, "Rs ")}`
//                   : "Details were corrected"
//               }${e.edit.editorName ? `\nEdited by ${e.edit.editorName}` : ""}${
//                 e.edit.remarks ? ` - "${e.edit.remarks}"` : ""
//               }`
//             : e.note,
//           e.performedByName,
//           rsAmount(e.amount),
//         ]),
//         [
//           { content: "Total", colSpan: 4 },
//           rsAmount(expensesFromMain + expensesFromPetty),
//         ],
//       ],
//       theme: "striped",
//       // FIXED - genuinely explicit fixed column widths now (instead
//       // of autoTable's default auto-sizing, which could squeeze or
//       // stretch columns unevenly depending on content length) - Time
//       // and Account stay narrow and left-aligned, Reason/By share the
//       // remaining space, Amount is a fixed right-aligned column -
//       // exactly the predictable, EOD-style table alignment asked for.
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         0: { cellWidth: 55 },
//         1: { cellWidth: 50 },
//         2: { cellWidth: "auto" },
//         3: { cellWidth: 80 },
//         4: { cellWidth: 75, halign: "right" },
//       },
//       didParseCell: (d) => {
//         const rawRow = d.row.raw as any[];
//         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
//           d.cell.styles.fontStyle = "bold";
//           d.cell.styles.fillColor = CARD_BG;
//         }
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   } else {
//     ensureSpace(50);
//     doc.setFillColor(...CARD_BG);
//     doc.roundedRect(margin, y, contentWidth, 34, 7, 7, "F");
//     doc.setFontSize(9.5);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text("No expenses recorded today.", margin + inset, y + 21);
//     doc.setFont(undefined as any, "normal");
//     y += 50;
//   }

//   /* ── Footer ───────────────────────────────────────────────── */
//   const pageCount = (doc.internal as any).getNumberOfPages();
//   for (let p = 1; p <= pageCount; p++) {
//     doc.setPage(p);
//     doc.setDrawColor(...HAIRLINE);
//     doc.setLineWidth(0.6);
//     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
//     doc.setFontSize(7.8);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "Branch"}`,
//       margin,
//       pageHeight - 26,
//     );
//     doc.setFontSize(9);
//     doc.setTextColor(...INK);
//     doc.text(`Page ${p} of ${pageCount}`, contentRight, pageHeight - 26, {
//       align: "right",
//     });
//   }

//   const arrayBuffer = doc.output("arraybuffer");
//   return Buffer.from(arrayBuffer);
// }

// // import jsPDF from "jspdf";
// // import autoTable from "jspdf-autotable";

// // function plainAmount(v: number | null): string {
// //   if (v == null) return "—";
// //   return Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// // }
// // function rsAmount(v: number | null): string {
// //   if (v == null) return "—";
// //   return `Rs. ${plainAmount(v)}`;
// // }

// // const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// // const INK: [number, number, number] = [20, 23, 31];
// // const MUTED: [number, number, number] = [78, 84, 98];
// // const HAIRLINE: [number, number, number] = [220, 221, 228];
// // const SUCCESS: [number, number, number] = [15, 138, 66];
// // const DANGER: [number, number, number] = [200, 30, 30];
// // const WARNING: [number, number, number] = [180, 95, 6];
// // const PAGE_BOTTOM_SAFE = 60;

// // function hexToRgb(hex?: string | null): [number, number, number] | null {
// //   if (!hex) return null;
// //   const m = hex.replace("#", "");
// //   const bigint = parseInt(m, 16);
// //   if (isNaN(bigint)) return null;
// //   return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
// // }
// // function lightTint(
// //   rgb: [number, number, number],
// //   t = 0.08,
// // ): [number, number, number] {
// //   return rgb.map((c) => Math.round(255 - t * (255 - c))) as [
// //     number,
// //     number,
// //     number,
// //   ];
// // }
// // function darkenTint(
// //   rgb: [number, number, number],
// //   t = 0.2,
// // ): [number, number, number] {
// //   return rgb.map((c) => Math.round(c * (1 - t))) as [number, number, number];
// // }

// // async function fetchImageAsDataUrl(
// //   url?: string | null,
// // ): Promise<{ dataUrl: string; format: string } | null> {
// //   if (!url) return null;
// //   try {
// //     const res = await fetch(url);
// //     if (!res.ok) return null;
// //     const arrayBuffer = await res.arrayBuffer();
// //     const base64 = Buffer.from(arrayBuffer).toString("base64");
// //     const contentType = res.headers.get("content-type") || "image/png";
// //     const format = contentType.includes("png")
// //       ? "PNG"
// //       : contentType.includes("webp")
// //         ? "WEBP"
// //         : "JPEG";
// //     return { dataUrl: `data:${contentType};base64,${base64}`, format };
// //   } catch (err) {
// //     console.warn("[Cash Drawer PDF] Logo could not be loaded", err);
// //     return null;
// //   }
// // }

// // function truncate(doc: jsPDF, text: string, maxWidth: number): string {
// //   let s = String(text);
// //   if (doc.getTextWidth(s) <= maxWidth) return s;
// //   while (s.length > 1 && doc.getTextWidth(s + "…") > maxWidth) {
// //     s = s.slice(0, -1);
// //   }
// //   return s + "…";
// // }

// // const TABLE_HEAD = (dark: [number, number, number]) => ({
// //   fillColor: dark,
// //   textColor: 255,
// //   fontSize: 8.6,
// //   fontStyle: "bold" as const,
// //   valign: "middle" as const,
// // });

// // export interface ExpenseEntry {
// //   time: Date | string;
// //   account: "main" | "petty";
// //   amount: number;
// //   note: string;
// //   performedByName: string;
// // }

// // export interface CashDrawerPdfInput {
// //   tenantName: string;
// //   tenantLogoUrl?: string | null;
// //   tenantColor?: string | null;
// //   dateLabel: string;
// //   branchLabel: string;
// //   openingMain: number | null;
// //   closingMain: number | null;
// //   openingPetty: number | null;
// //   closingPetty: number | null;
// //   cashSalesTotal: number;
// //   // NEW (Phase E) - where today's cash sales actually came from (card
// //   // recharges/reissues, direct sales, party/booking payments). Always
// //   // sums to exactly cashSalesTotal - same ledger rows, grouped one
// //   // level finer. Optional so a caller on an older contract (or a
// //   // zero-cash day) doesn't need to supply it.
// //   cashSalesBySource?: { sourceType: string; label: string; amount: number }[];
// //   expensesFromMain: number;
// //   expensesFromPetty: number;
// //   transferredToPetty: number;
// //   expenseEntries: ExpenseEntry[];
// //   isClosed: boolean;
// //   varianceMain: number | null;
// //   variancePetty: number | null;
// // }

// // export async function buildCashDrawerPdfBuffer(
// //   input: CashDrawerPdfInput,
// // ): Promise<Buffer> {
// //   const {
// //     tenantName,
// //     tenantLogoUrl,
// //     tenantColor,
// //     dateLabel,
// //     branchLabel,
// //     openingMain,
// //     closingMain,
// //     openingPetty,
// //     closingPetty,
// //     cashSalesTotal,
// //     cashSalesBySource,
// //     expensesFromMain,
// //     expensesFromPetty,
// //     transferredToPetty,
// //     expenseEntries,
// //     isClosed,
// //     varianceMain,
// //     variancePetty,
// //   } = input;

// //   const doc = new jsPDF({ unit: "pt", format: "a4" });
// //   const pageWidth = doc.internal.pageSize.getWidth();
// //   const pageHeight = doc.internal.pageSize.getHeight();
// //   const margin = 40;
// //   const contentRight = pageWidth - margin;
// //   const contentWidth = pageWidth - margin * 2;
// //   const inset = 14;

// //   const brand = hexToRgb(tenantColor) || BRAND_DEFAULT;
// //   const brandDark = darkenTint(brand, 0.25);
// //   const CARD_BG = lightTint(brand, 0.07);

// //   const logo = await fetchImageAsDataUrl(tenantLogoUrl);

// //   const decoratePage = () => {
// //     doc.setFillColor(...brand);
// //     doc.rect(0, 0, pageWidth, 6, "F");
// //     doc.setFillColor(...brandDark);
// //     doc.rect(0, 0, pageWidth, 2, "F");
// //   };

// //   let y = 0;
// //   const newPage = () => {
// //     doc.addPage();
// //     decoratePage();
// //     y = margin + 8;
// //   };
// //   const ensureSpace = (needed: number) => {
// //     if (y + needed > pageHeight - PAGE_BOTTOM_SAFE) newPage();
// //   };

// //   const sectionHeading = (text: string, ly: number) => {
// //     doc.setFillColor(...brand);
// //     doc.roundedRect(margin, ly - 12, 4, 15, 1.5, 1.5, "F");
// //     doc.setFontSize(13);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...INK);
// //     doc.text(text, margin + 12, ly);
// //     doc.setFont(undefined as any, "normal");
// //     return ly + 23;
// //   };

// //   // FIXED - genuinely the same CARD_H/MAX_PER_ROW/gap constants and
// //   // equal-width-column math eodPdfServer.ts uses for its stat cards,
// //   // so every row of cards here lines up pixel-for-pixel the same way
// //   // the EOD report's cards do - same card height, same gap, same
// //   // left-accent-bar treatment, same label/value/sub typography.
// //   const CARD_H = 64;
// //   const ROW_GAP = 10;
// //   const GAP = 8;

// //   const drawStatCard = (
// //     x: number,
// //     cardY: number,
// //     w: number,
// //     item: {
// //       label: string;
// //       value: string;
// //       sub?: string;
// //       color?: [number, number, number];
// //     },
// //   ) => {
// //     const { label, value, sub, color } = item;
// //     doc.setFillColor(...CARD_BG);
// //     doc.roundedRect(x, cardY, w, CARD_H, 7, 7, "F");
// //     doc.setFillColor(...(color || brand));
// //     doc.roundedRect(x, cardY, 4, CARD_H, 2, 2, "F");

// //     const textX = x + inset;
// //     const textW = w - inset - 10;
// //     doc.setFontSize(7.6);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text(truncate(doc, label.toUpperCase(), textW), textX, cardY + 18);
// //     doc.setFontSize(15.5);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...(color || INK));
// //     doc.text(truncate(doc, value, textW), textX, cardY + 39);
// //     if (sub) {
// //       doc.setFontSize(7.6);
// //       doc.setFont(undefined as any, "bold");
// //       doc.setTextColor(...MUTED);
// //       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
// //     }
// //   };

// //   // Equal-width row for however many cards are passed - genuinely
// //   // the same approach as eodPdfServer.ts's drawStatRow, just without
// //   // its MAX_PER_ROW=3 wrap (this report never needs more than 4
// //   // cards in a row, and 4 equal columns still read cleanly at A4
// //   // width).
// //   const drawStatRow = (startY: number, items: any[]) => {
// //     const w = (contentWidth - GAP * (items.length - 1)) / items.length;
// //     items.forEach((it, idx) =>
// //       drawStatCard(margin + idx * (w + GAP), startY, w, it),
// //     );
// //     return startY + CARD_H + ROW_GAP;
// //   };

// //   /* ── Header ─────────────────────────────────────────────── */
// //   decoratePage();
// //   y = 52;
// //   const logoSize = 44;
// //   if (logo) {
// //     try {
// //       doc.setFillColor(...CARD_BG);
// //       doc.roundedRect(margin - 4, 18, logoSize + 8, logoSize + 8, 8, 8, "F");
// //       doc.addImage(logo.dataUrl, logo.format, margin, 22, logoSize, logoSize);
// //     } catch {}
// //   } else {
// //     const initial = (tenantName || "G").trim()[0]?.toUpperCase() || "G";
// //     doc.setFillColor(...brand);
// //     doc.circle(margin + logoSize / 2, 22 + logoSize / 2, logoSize / 2, "F");
// //     doc.setFontSize(21);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(255, 255, 255);
// //     doc.text(initial, margin + logoSize / 2, 22 + logoSize / 2 + 7.5, {
// //       align: "center",
// //     });
// //     doc.setFont(undefined as any, "normal");
// //   }

// //   const titleX = margin + logoSize + 16;
// //   doc.setFontSize(19);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...INK);
// //   doc.text(truncate(doc, tenantName || "GameOn India", 260), titleX, y - 12);
// //   doc.setFontSize(10.5);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...brand);
// //   doc.text("Cash Drawer Daily Report", titleX, y + 5);

// //   const branchText = branchLabel || "Branch";
// //   doc.setFontSize(9);
// //   doc.setFont(undefined as any, "bold");
// //   const pillW = doc.getTextWidth(branchText) + 22;
// //   doc.setFillColor(...brand);
// //   doc.roundedRect(contentRight - pillW, 26, pillW, 19, 9.5, 9.5, "F");
// //   doc.setTextColor(255, 255, 255);
// //   doc.text(branchText, contentRight - pillW / 2, 39, { align: "center" });

// //   doc.setFontSize(8.8);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...MUTED);
// //   doc.text(dateLabel, contentRight, 58, { align: "right" });

// //   y = 88;
// //   doc.setDrawColor(...HAIRLINE);
// //   doc.setLineWidth(0.6);
// //   doc.line(margin, y, contentRight, y);
// //   y += 20;

// //   // Status pill
// //   const statusColor = isClosed ? SUCCESS : WARNING;
// //   const statusText = isClosed ? "Day Closed & Reconciled" : "Not Yet Closed";
// //   doc.setFillColor(...lightTint(statusColor, 0.1));
// //   doc.roundedRect(margin, y, contentWidth, 24, 6, 6, "F");
// //   doc.setFillColor(...statusColor);
// //   doc.circle(margin + 16, y + 12, 4, "F");
// //   doc.setFontSize(9.5);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...statusColor);
// //   doc.text(statusText, margin + 26, y + 15.5);
// //   y += 38;

// //   /* ── Main Cash — genuinely 2 even rows of cards, matching EOD ── */
// //   y = sectionHeading("Main Cash", y);
// //   y = drawStatRow(y, [
// //     { label: "Opening", value: rsAmount(openingMain), color: INK },
// //     { label: "Cash Sales", value: rsAmount(cashSalesTotal), color: SUCCESS },
// //     {
// //       label: "Expenses",
// //       value: `- ${rsAmount(expensesFromMain)}`,
// //       color: DANGER,
// //     },
// //     {
// //       label: "To Petty",
// //       value: `- ${rsAmount(transferredToPetty)}`,
// //       color: WARNING,
// //     },
// //   ]);
// //   y = drawStatRow(y, [
// //     {
// //       label: "Closing Balance (Main)",
// //       value: rsAmount(closingMain),
// //       color: brand,
// //       sub:
// //         isClosed && varianceMain != null && Math.abs(varianceMain) >= 0.01
// //           ? `Variance: ${varianceMain > 0 ? "+" : ""}${rsAmount(varianceMain)}`
// //           : isClosed
// //             ? "Counted matched exactly"
// //             : "Not yet closed",
// //     },
// //   ]);
// //   y += 14;

// //   /* ── NEW (Phase E) - Cash Sales by source. "Cash Sales" above is
// //      one lump figure; this breaks it down by WHERE it actually came
// //      from - card recharges/reissues, direct sales, or party/booking
// //      payments - all three of which feed the same drawer since Phase
// //      B. The three rows always sum to exactly the Cash Sales figure
// //      above (same ledger rows, grouped one level finer), so this is
// //      new visibility, not a second, possibly-disagreeing total. Shown
// //      only when there's more than one source today - a branch that
// //      only ever takes card recharges in cash gains nothing from a
// //      one-row "breakdown" repeating the same number. ──────────── */
// //   if (cashSalesBySource && cashSalesBySource.length > 1) {
// //     ensureSpace(24 + cashSalesBySource.length * 20 + 14);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Cash Sales — by Source", "Amount"]],
// //       body: [
// //         ...cashSalesBySource.map((s) => [s.label, rsAmount(s.amount)]),
// //         [
// //           { content: "Total", styles: { fontStyle: "bold" } },
// //           rsAmount(cashSalesTotal),
// //         ],
// //       ],
// //       theme: "plain",
// //       styles: {
// //         fontSize: 8.4,
// //         cellPadding: { top: 5, bottom: 5, left: 10, right: 10 },
// //         textColor: MUTED,
// //       },
// //       headStyles: { ...TABLE_HEAD(brand), fontSize: 8 },
// //       columnStyles: { 1: { halign: "right", textColor: INK } },
// //       didParseCell: (d) => {
// //         if (d.row.index === cashSalesBySource.length) {
// //           d.cell.styles.fontStyle = "bold";
// //           d.cell.styles.textColor = INK;
// //           d.cell.styles.fillColor = CARD_BG;
// //         }
// //       },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 16;
// //   }

// //   /* ── Petty Cash — genuinely same alignment language ──────── */
// //   y = sectionHeading("Petty Cash", y);
// //   y = drawStatRow(y, [
// //     { label: "Opening", value: rsAmount(openingPetty), color: INK },
// //     {
// //       label: "Received from Main",
// //       value: `+ ${rsAmount(transferredToPetty)}`,
// //       color: SUCCESS,
// //     },
// //     {
// //       label: "Expenses",
// //       value: `- ${rsAmount(expensesFromPetty)}`,
// //       color: DANGER,
// //     },
// //   ]);
// //   y = drawStatRow(y, [
// //     {
// //       label: "Closing Balance (Petty)",
// //       value: rsAmount(closingPetty),
// //       color: brand,
// //       sub:
// //         isClosed && variancePetty != null && Math.abs(variancePetty) >= 0.01
// //           ? `Variance: ${variancePetty > 0 ? "+" : ""}${rsAmount(variancePetty)}`
// //           : isClosed
// //             ? "Counted matched exactly"
// //             : "Not yet closed",
// //     },
// //   ]);
// //   y += 18;

// //   /* ── Itemized Expenses — the actual ask ───────────────────── */
// //   ensureSpace(80);
// //   if (expenseEntries.length > 0) {
// //     y = sectionHeading(`Today's Expenses (${expenseEntries.length})`, y);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Time", "Account", "Reason", "By", "Amount"]],
// //       body: [
// //         ...expenseEntries.map((e) => [
// //           new Date(e.time).toLocaleTimeString("en-IN", {
// //             hour: "2-digit",
// //             minute: "2-digit",
// //             timeZone: "Asia/Kolkata",
// //           }),
// //           e.account === "main" ? "Main" : "Petty",
// //           e.note,
// //           e.performedByName,
// //           rsAmount(e.amount),
// //         ]),
// //         [
// //           { content: "Total", colSpan: 4 },
// //           rsAmount(expensesFromMain + expensesFromPetty),
// //         ],
// //       ],
// //       theme: "striped",
// //       // FIXED - genuinely explicit fixed column widths now (instead
// //       // of autoTable's default auto-sizing, which could squeeze or
// //       // stretch columns unevenly depending on content length) - Time
// //       // and Account stay narrow and left-aligned, Reason/By share the
// //       // remaining space, Amount is a fixed right-aligned column -
// //       // exactly the predictable, EOD-style table alignment asked for.
// //       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
// //       headStyles: TABLE_HEAD(brand),
// //       columnStyles: {
// //         0: { cellWidth: 55 },
// //         1: { cellWidth: 50 },
// //         2: { cellWidth: "auto" },
// //         3: { cellWidth: 80 },
// //         4: { cellWidth: 75, halign: "right" },
// //       },
// //       didParseCell: (d) => {
// //         const rawRow = d.row.raw as any[];
// //         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
// //           d.cell.styles.fontStyle = "bold";
// //           d.cell.styles.fillColor = CARD_BG;
// //         }
// //       },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 20;
// //   } else {
// //     ensureSpace(50);
// //     doc.setFillColor(...CARD_BG);
// //     doc.roundedRect(margin, y, contentWidth, 34, 7, 7, "F");
// //     doc.setFontSize(9.5);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text("No expenses recorded today.", margin + inset, y + 21);
// //     doc.setFont(undefined as any, "normal");
// //     y += 50;
// //   }

// //   /* ── Footer ───────────────────────────────────────────────── */
// //   const pageCount = (doc.internal as any).getNumberOfPages();
// //   for (let p = 1; p <= pageCount; p++) {
// //     doc.setPage(p);
// //     doc.setDrawColor(...HAIRLINE);
// //     doc.setLineWidth(0.6);
// //     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
// //     doc.setFontSize(7.8);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text(
// //       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "Branch"}`,
// //       margin,
// //       pageHeight - 26,
// //     );
// //     doc.setFontSize(9);
// //     doc.setTextColor(...INK);
// //     doc.text(`Page ${p} of ${pageCount}`, contentRight, pageHeight - 26, {
// //       align: "right",
// //     });
// //   }

// //   const arrayBuffer = doc.output("arraybuffer");
// //   return Buffer.from(arrayBuffer);
// // }

// import jsPDF from "jspdf";
// import autoTable from "jspdf-autotable";

// function plainAmount(v: number | null): string {
//   if (v == null) return "—";
//   return Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// }
// function rsAmount(v: number | null): string {
//   if (v == null) return "—";
//   return `Rs. ${plainAmount(v)}`;
// }

// const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// const INK: [number, number, number] = [20, 23, 31];
// const MUTED: [number, number, number] = [78, 84, 98];
// const HAIRLINE: [number, number, number] = [220, 221, 228];
// const SUCCESS: [number, number, number] = [15, 138, 66];
// const DANGER: [number, number, number] = [200, 30, 30];
// const WARNING: [number, number, number] = [180, 95, 6];
// const PAGE_BOTTOM_SAFE = 60;

// function hexToRgb(hex?: string | null): [number, number, number] | null {
//   if (!hex) return null;
//   const m = hex.replace("#", "");
//   const bigint = parseInt(m, 16);
//   if (isNaN(bigint)) return null;
//   return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
// }
// function lightTint(
//   rgb: [number, number, number],
//   t = 0.08,
// ): [number, number, number] {
//   return rgb.map((c) => Math.round(255 - t * (255 - c))) as [
//     number,
//     number,
//     number,
//   ];
// }
// function darkenTint(
//   rgb: [number, number, number],
//   t = 0.2,
// ): [number, number, number] {
//   return rgb.map((c) => Math.round(c * (1 - t))) as [number, number, number];
// }

// async function fetchImageAsDataUrl(
//   url?: string | null,
// ): Promise<{ dataUrl: string; format: string } | null> {
//   if (!url) return null;
//   try {
//     const res = await fetch(url);
//     if (!res.ok) return null;
//     const arrayBuffer = await res.arrayBuffer();
//     const base64 = Buffer.from(arrayBuffer).toString("base64");
//     const contentType = res.headers.get("content-type") || "image/png";
//     const format = contentType.includes("png")
//       ? "PNG"
//       : contentType.includes("webp")
//         ? "WEBP"
//         : "JPEG";
//     return { dataUrl: `data:${contentType};base64,${base64}`, format };
//   } catch (err) {
//     console.warn("[Cash Drawer PDF] Logo could not be loaded", err);
//     return null;
//   }
// }

// function truncate(doc: jsPDF, text: string, maxWidth: number): string {
//   let s = String(text);
//   if (doc.getTextWidth(s) <= maxWidth) return s;
//   while (s.length > 1 && doc.getTextWidth(s + "…") > maxWidth) {
//     s = s.slice(0, -1);
//   }
//   return s + "…";
// }

// const TABLE_HEAD = (dark: [number, number, number]) => ({
//   fillColor: dark,
//   textColor: 255,
//   fontSize: 8.6,
//   fontStyle: "bold" as const,
//   valign: "middle" as const,
// });

// export interface ExpenseEntry {
//   time: Date | string;
//   account: "main" | "petty";
//   amount: number;
//   note: string;
//   performedByName: string;
// }

// export interface CashDrawerPdfInput {
//   tenantName: string;
//   tenantLogoUrl?: string | null;
//   tenantColor?: string | null;
//   dateLabel: string;
//   branchLabel: string;
//   openingMain: number | null;
//   closingMain: number | null;
//   openingPetty: number | null;
//   closingPetty: number | null;
//   cashSalesTotal: number;
//   // NEW (Phase E) - where today's cash sales actually came from (card
//   // recharges/reissues, direct sales, party/booking payments). Always
//   // sums to exactly cashSalesTotal - same ledger rows, grouped one
//   // level finer. Optional so a caller on an older contract (or a
//   // zero-cash day) doesn't need to supply it.
//   cashSalesBySource?: { sourceType: string; label: string; amount: number }[];
//   expensesFromMain: number;
//   expensesFromPetty: number;
//   transferredToPetty: number;
//   // Store-to-store cash handover (optional so older callers keep working)
//   handoverSent?: number;
//   handoverReceived?: number;
//   handoverReturned?: number;
//   expenseEntries: ExpenseEntry[];
//   isClosed: boolean;
//   varianceMain: number | null;
//   variancePetty: number | null;
// }

// export async function buildCashDrawerPdfBuffer(
//   input: CashDrawerPdfInput,
// ): Promise<Buffer> {
//   const {
//     tenantName,
//     tenantLogoUrl,
//     tenantColor,
//     dateLabel,
//     branchLabel,
//     openingMain,
//     closingMain,
//     openingPetty,
//     closingPetty,
//     cashSalesTotal,
//     cashSalesBySource,
//     expensesFromMain,
//     expensesFromPetty,
//     transferredToPetty,
//     handoverSent = 0,
//     handoverReceived = 0,
//     handoverReturned = 0,
//     expenseEntries,
//     isClosed,
//     varianceMain,
//     variancePetty,
//   } = input;

//   const doc = new jsPDF({ unit: "pt", format: "a4" });
//   const pageWidth = doc.internal.pageSize.getWidth();
//   const pageHeight = doc.internal.pageSize.getHeight();
//   const margin = 40;
//   const contentRight = pageWidth - margin;
//   const contentWidth = pageWidth - margin * 2;
//   const inset = 14;

//   const brand = hexToRgb(tenantColor) || BRAND_DEFAULT;
//   const brandDark = darkenTint(brand, 0.25);
//   const CARD_BG = lightTint(brand, 0.07);

//   const logo = await fetchImageAsDataUrl(tenantLogoUrl);

//   const decoratePage = () => {
//     doc.setFillColor(...brand);
//     doc.rect(0, 0, pageWidth, 6, "F");
//     doc.setFillColor(...brandDark);
//     doc.rect(0, 0, pageWidth, 2, "F");
//   };

//   let y = 0;
//   const newPage = () => {
//     doc.addPage();
//     decoratePage();
//     y = margin + 8;
//   };
//   const ensureSpace = (needed: number) => {
//     if (y + needed > pageHeight - PAGE_BOTTOM_SAFE) newPage();
//   };

//   const sectionHeading = (text: string, ly: number) => {
//     doc.setFillColor(...brand);
//     doc.roundedRect(margin, ly - 12, 4, 15, 1.5, 1.5, "F");
//     doc.setFontSize(13);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...INK);
//     doc.text(text, margin + 12, ly);
//     doc.setFont(undefined as any, "normal");
//     return ly + 23;
//   };

//   // FIXED - genuinely the same CARD_H/MAX_PER_ROW/gap constants and
//   // equal-width-column math eodPdfServer.ts uses for its stat cards,
//   // so every row of cards here lines up pixel-for-pixel the same way
//   // the EOD report's cards do - same card height, same gap, same
//   // left-accent-bar treatment, same label/value/sub typography.
//   const CARD_H = 64;
//   const ROW_GAP = 10;
//   const GAP = 8;

//   const drawStatCard = (
//     x: number,
//     cardY: number,
//     w: number,
//     item: {
//       label: string;
//       value: string;
//       sub?: string;
//       color?: [number, number, number];
//     },
//   ) => {
//     const { label, value, sub, color } = item;
//     doc.setFillColor(...CARD_BG);
//     doc.roundedRect(x, cardY, w, CARD_H, 7, 7, "F");
//     doc.setFillColor(...(color || brand));
//     doc.roundedRect(x, cardY, 4, CARD_H, 2, 2, "F");

//     const textX = x + inset;
//     const textW = w - inset - 10;
//     doc.setFontSize(7.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(truncate(doc, label.toUpperCase(), textW), textX, cardY + 18);
//     doc.setFontSize(15.5);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...(color || INK));
//     doc.text(truncate(doc, value, textW), textX, cardY + 39);
//     if (sub) {
//       doc.setFontSize(7.6);
//       doc.setFont(undefined as any, "bold");
//       doc.setTextColor(...MUTED);
//       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
//     }
//   };

//   // Equal-width row for however many cards are passed - genuinely
//   // the same approach as eodPdfServer.ts's drawStatRow, just without
//   // its MAX_PER_ROW=3 wrap (this report never needs more than 4
//   // cards in a row, and 4 equal columns still read cleanly at A4
//   // width).
//   const drawStatRow = (startY: number, items: any[]) => {
//     const w = (contentWidth - GAP * (items.length - 1)) / items.length;
//     items.forEach((it, idx) =>
//       drawStatCard(margin + idx * (w + GAP), startY, w, it),
//     );
//     return startY + CARD_H + ROW_GAP;
//   };

//   /* ── Header ─────────────────────────────────────────────── */
//   decoratePage();
//   y = 52;
//   const logoSize = 44;
//   if (logo) {
//     try {
//       doc.setFillColor(...CARD_BG);
//       doc.roundedRect(margin - 4, 18, logoSize + 8, logoSize + 8, 8, 8, "F");
//       doc.addImage(logo.dataUrl, logo.format, margin, 22, logoSize, logoSize);
//     } catch {}
//   } else {
//     const initial = (tenantName || "G").trim()[0]?.toUpperCase() || "G";
//     doc.setFillColor(...brand);
//     doc.circle(margin + logoSize / 2, 22 + logoSize / 2, logoSize / 2, "F");
//     doc.setFontSize(21);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(255, 255, 255);
//     doc.text(initial, margin + logoSize / 2, 22 + logoSize / 2 + 7.5, {
//       align: "center",
//     });
//     doc.setFont(undefined as any, "normal");
//   }

//   const titleX = margin + logoSize + 16;
//   doc.setFontSize(19);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...INK);
//   doc.text(truncate(doc, tenantName || "GameOn India", 260), titleX, y - 12);
//   doc.setFontSize(10.5);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...brand);
//   doc.text("Cash Drawer Daily Report", titleX, y + 5);

//   const branchText = branchLabel || "Branch";
//   doc.setFontSize(9);
//   doc.setFont(undefined as any, "bold");
//   const pillW = doc.getTextWidth(branchText) + 22;
//   doc.setFillColor(...brand);
//   doc.roundedRect(contentRight - pillW, 26, pillW, 19, 9.5, 9.5, "F");
//   doc.setTextColor(255, 255, 255);
//   doc.text(branchText, contentRight - pillW / 2, 39, { align: "center" });

//   doc.setFontSize(8.8);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text(dateLabel, contentRight, 58, { align: "right" });

//   y = 88;
//   doc.setDrawColor(...HAIRLINE);
//   doc.setLineWidth(0.6);
//   doc.line(margin, y, contentRight, y);
//   y += 20;

//   // Status pill
//   const statusColor = isClosed ? SUCCESS : WARNING;
//   const statusText = isClosed ? "Day Closed & Reconciled" : "Not Yet Closed";
//   doc.setFillColor(...lightTint(statusColor, 0.1));
//   doc.roundedRect(margin, y, contentWidth, 24, 6, 6, "F");
//   doc.setFillColor(...statusColor);
//   doc.circle(margin + 16, y + 12, 4, "F");
//   doc.setFontSize(9.5);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...statusColor);
//   doc.text(statusText, margin + 26, y + 15.5);
//   y += 38;

//   /* ── Main Cash — genuinely 2 even rows of cards, matching EOD ── */
//   y = sectionHeading("Main Cash", y);
//   y = drawStatRow(y, [
//     { label: "Opening", value: rsAmount(openingMain), color: INK },
//     { label: "Cash Sales", value: rsAmount(cashSalesTotal), color: SUCCESS },
//     {
//       label: "Expenses",
//       value: `- ${rsAmount(expensesFromMain)}`,
//       color: DANGER,
//     },
//     {
//       label: "To Petty",
//       value: `- ${rsAmount(transferredToPetty)}`,
//       color: WARNING,
//     },
//   ]);
//   if (handoverSent > 0 || handoverReceived > 0 || handoverReturned > 0) {
//     y = drawStatRow(y, [
//       ...(handoverSent > 0
//         ? [
//             {
//               label: "Cash Sent (Handover)",
//               value: `- ${rsAmount(handoverSent)}`,
//               color: DANGER,
//             },
//           ]
//         : []),
//       ...(handoverReceived > 0
//         ? [
//             {
//               label: "Cash Received (Handover)",
//               value: `+ ${rsAmount(handoverReceived)}`,
//               color: SUCCESS,
//             },
//           ]
//         : []),
//       ...(handoverReturned > 0
//         ? [
//             {
//               label: "Handover Returned",
//               value: `+ ${rsAmount(handoverReturned)}`,
//               color: SUCCESS,
//             },
//           ]
//         : []),
//     ]);
//   }
//   y = drawStatRow(y, [
//     {
//       label: "Closing Balance (Main)",
//       value: rsAmount(closingMain),
//       color: brand,
//       sub:
//         isClosed && varianceMain != null && Math.abs(varianceMain) >= 0.01
//           ? `Variance: ${varianceMain > 0 ? "+" : ""}${rsAmount(varianceMain)}`
//           : isClosed
//             ? "Counted matched exactly"
//             : "Not yet closed",
//     },
//   ]);
//   y += 14;

//   /* ── NEW (Phase E) - Cash Sales by source. "Cash Sales" above is
//      one lump figure; this breaks it down by WHERE it actually came
//      from - card recharges/reissues, direct sales, or party/booking
//      payments - all three of which feed the same drawer since Phase
//      B. The three rows always sum to exactly the Cash Sales figure
//      above (same ledger rows, grouped one level finer), so this is
//      new visibility, not a second, possibly-disagreeing total. Shown
//      only when there's more than one source today - a branch that
//      only ever takes card recharges in cash gains nothing from a
//      one-row "breakdown" repeating the same number. ──────────── */
//   if (cashSalesBySource && cashSalesBySource.length > 1) {
//     ensureSpace(24 + cashSalesBySource.length * 20 + 14);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Cash Sales — by Source", "Amount"]],
//       body: [
//         ...cashSalesBySource.map((s) => [s.label, rsAmount(s.amount)]),
//         [
//           { content: "Total", styles: { fontStyle: "bold" } },
//           rsAmount(cashSalesTotal),
//         ],
//       ],
//       theme: "plain",
//       styles: {
//         fontSize: 8.4,
//         cellPadding: { top: 5, bottom: 5, left: 10, right: 10 },
//         textColor: MUTED,
//       },
//       headStyles: { ...TABLE_HEAD(brand), fontSize: 8 },
//       columnStyles: { 1: { halign: "right", textColor: INK } },
//       didParseCell: (d) => {
//         if (d.row.index === cashSalesBySource.length) {
//           d.cell.styles.fontStyle = "bold";
//           d.cell.styles.textColor = INK;
//           d.cell.styles.fillColor = CARD_BG;
//         }
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 16;
//   }

//   /* ── Petty Cash — genuinely same alignment language ──────── */
//   y = sectionHeading("Petty Cash", y);
//   y = drawStatRow(y, [
//     { label: "Opening", value: rsAmount(openingPetty), color: INK },
//     {
//       label: "Received from Main",
//       value: `+ ${rsAmount(transferredToPetty)}`,
//       color: SUCCESS,
//     },
//     {
//       label: "Expenses",
//       value: `- ${rsAmount(expensesFromPetty)}`,
//       color: DANGER,
//     },
//   ]);
//   y = drawStatRow(y, [
//     {
//       label: "Closing Balance (Petty)",
//       value: rsAmount(closingPetty),
//       color: brand,
//       sub:
//         isClosed && variancePetty != null && Math.abs(variancePetty) >= 0.01
//           ? `Variance: ${variancePetty > 0 ? "+" : ""}${rsAmount(variancePetty)}`
//           : isClosed
//             ? "Counted matched exactly"
//             : "Not yet closed",
//     },
//   ]);
//   y += 18;

//   /* ── Itemized Expenses — the actual ask ───────────────────── */
//   ensureSpace(80);
//   if (expenseEntries.length > 0) {
//     y = sectionHeading(`Today's Expenses (${expenseEntries.length})`, y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Time", "Account", "Reason", "By", "Amount"]],
//       body: [
//         ...expenseEntries.map((e) => [
//           new Date(e.time).toLocaleTimeString("en-IN", {
//             hour: "2-digit",
//             minute: "2-digit",
//             timeZone: "Asia/Kolkata",
//           }),
//           e.account === "main" ? "Main" : "Petty",
//           e.note,
//           e.performedByName,
//           rsAmount(e.amount),
//         ]),
//         [
//           { content: "Total", colSpan: 4 },
//           rsAmount(expensesFromMain + expensesFromPetty),
//         ],
//       ],
//       theme: "striped",
//       // FIXED - genuinely explicit fixed column widths now (instead
//       // of autoTable's default auto-sizing, which could squeeze or
//       // stretch columns unevenly depending on content length) - Time
//       // and Account stay narrow and left-aligned, Reason/By share the
//       // remaining space, Amount is a fixed right-aligned column -
//       // exactly the predictable, EOD-style table alignment asked for.
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         0: { cellWidth: 55 },
//         1: { cellWidth: 50 },
//         2: { cellWidth: "auto" },
//         3: { cellWidth: 80 },
//         4: { cellWidth: 75, halign: "right" },
//       },
//       didParseCell: (d) => {
//         const rawRow = d.row.raw as any[];
//         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
//           d.cell.styles.fontStyle = "bold";
//           d.cell.styles.fillColor = CARD_BG;
//         }
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   } else {
//     ensureSpace(50);
//     doc.setFillColor(...CARD_BG);
//     doc.roundedRect(margin, y, contentWidth, 34, 7, 7, "F");
//     doc.setFontSize(9.5);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text("No expenses recorded today.", margin + inset, y + 21);
//     doc.setFont(undefined as any, "normal");
//     y += 50;
//   }

//   /* ── Footer ───────────────────────────────────────────────── */
//   const pageCount = (doc.internal as any).getNumberOfPages();
//   for (let p = 1; p <= pageCount; p++) {
//     doc.setPage(p);
//     doc.setDrawColor(...HAIRLINE);
//     doc.setLineWidth(0.6);
//     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
//     doc.setFontSize(7.8);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "Branch"}`,
//       margin,
//       pageHeight - 26,
//     );
//     doc.setFontSize(9);
//     doc.setTextColor(...INK);
//     doc.text(`Page ${p} of ${pageCount}`, contentRight, pageHeight - 26, {
//       align: "right",
//     });
//   }

//   const arrayBuffer = doc.output("arraybuffer");
//   return Buffer.from(arrayBuffer);
// }

// import jsPDF from "jspdf";
// import autoTable from "jspdf-autotable";

// function plainAmount(v: number | null): string {
//   if (v == null) return "—";
//   return Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// }
// function rsAmount(v: number | null): string {
//   if (v == null) return "—";
//   return `Rs. ${plainAmount(v)}`;
// }

// const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// const INK: [number, number, number] = [20, 23, 31];
// const MUTED: [number, number, number] = [78, 84, 98];
// const HAIRLINE: [number, number, number] = [220, 221, 228];
// const SUCCESS: [number, number, number] = [15, 138, 66];
// const DANGER: [number, number, number] = [200, 30, 30];
// const WARNING: [number, number, number] = [180, 95, 6];
// const PAGE_BOTTOM_SAFE = 60;

// function hexToRgb(hex?: string | null): [number, number, number] | null {
//   if (!hex) return null;
//   const m = hex.replace("#", "");
//   const bigint = parseInt(m, 16);
//   if (isNaN(bigint)) return null;
//   return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
// }
// function lightTint(
//   rgb: [number, number, number],
//   t = 0.08,
// ): [number, number, number] {
//   return rgb.map((c) => Math.round(255 - t * (255 - c))) as [
//     number,
//     number,
//     number,
//   ];
// }
// function darkenTint(
//   rgb: [number, number, number],
//   t = 0.2,
// ): [number, number, number] {
//   return rgb.map((c) => Math.round(c * (1 - t))) as [number, number, number];
// }

// async function fetchImageAsDataUrl(
//   url?: string | null,
// ): Promise<{ dataUrl: string; format: string } | null> {
//   if (!url) return null;
//   try {
//     const res = await fetch(url);
//     if (!res.ok) return null;
//     const arrayBuffer = await res.arrayBuffer();
//     const base64 = Buffer.from(arrayBuffer).toString("base64");
//     const contentType = res.headers.get("content-type") || "image/png";
//     const format = contentType.includes("png")
//       ? "PNG"
//       : contentType.includes("webp")
//         ? "WEBP"
//         : "JPEG";
//     return { dataUrl: `data:${contentType};base64,${base64}`, format };
//   } catch (err) {
//     console.warn("[Cash Drawer PDF] Logo could not be loaded", err);
//     return null;
//   }
// }

// function truncate(doc: jsPDF, text: string, maxWidth: number): string {
//   let s = String(text);
//   if (doc.getTextWidth(s) <= maxWidth) return s;
//   while (s.length > 1 && doc.getTextWidth(s + "…") > maxWidth) {
//     s = s.slice(0, -1);
//   }
//   return s + "…";
// }

// const TABLE_HEAD = (dark: [number, number, number]) => ({
//   fillColor: dark,
//   textColor: 255,
//   fontSize: 8.6,
//   fontStyle: "bold" as const,
//   valign: "middle" as const,
// });

// export interface ExpenseEntry {
//   time: Date | string;
//   account: "main" | "petty";
//   amount: number;
//   note: string;
//   performedByName: string;
// }

// export interface CashDrawerPdfInput {
//   tenantName: string;
//   tenantLogoUrl?: string | null;
//   tenantColor?: string | null;
//   dateLabel: string;
//   branchLabel: string;
//   openingMain: number | null;
//   closingMain: number | null;
//   openingPetty: number | null;
//   closingPetty: number | null;
//   cashSalesTotal: number;
//   // NEW (Phase E) - where today's cash sales actually came from (card
//   // recharges/reissues, direct sales, party/booking payments). Always
//   // sums to exactly cashSalesTotal - same ledger rows, grouped one
//   // level finer. Optional so a caller on an older contract (or a
//   // zero-cash day) doesn't need to supply it.
//   cashSalesBySource?: { sourceType: string; label: string; amount: number }[];
//   expensesFromMain: number;
//   expensesFromPetty: number;
//   transferredToPetty: number;
//   expenseEntries: ExpenseEntry[];
//   isClosed: boolean;
//   varianceMain: number | null;
//   variancePetty: number | null;
// }

// export async function buildCashDrawerPdfBuffer(
//   input: CashDrawerPdfInput,
// ): Promise<Buffer> {
//   const {
//     tenantName,
//     tenantLogoUrl,
//     tenantColor,
//     dateLabel,
//     branchLabel,
//     openingMain,
//     closingMain,
//     openingPetty,
//     closingPetty,
//     cashSalesTotal,
//     cashSalesBySource,
//     expensesFromMain,
//     expensesFromPetty,
//     transferredToPetty,
//     expenseEntries,
//     isClosed,
//     varianceMain,
//     variancePetty,
//   } = input;

//   const doc = new jsPDF({ unit: "pt", format: "a4" });
//   const pageWidth = doc.internal.pageSize.getWidth();
//   const pageHeight = doc.internal.pageSize.getHeight();
//   const margin = 40;
//   const contentRight = pageWidth - margin;
//   const contentWidth = pageWidth - margin * 2;
//   const inset = 14;

//   const brand = hexToRgb(tenantColor) || BRAND_DEFAULT;
//   const brandDark = darkenTint(brand, 0.25);
//   const CARD_BG = lightTint(brand, 0.07);

//   const logo = await fetchImageAsDataUrl(tenantLogoUrl);

//   const decoratePage = () => {
//     doc.setFillColor(...brand);
//     doc.rect(0, 0, pageWidth, 6, "F");
//     doc.setFillColor(...brandDark);
//     doc.rect(0, 0, pageWidth, 2, "F");
//   };

//   let y = 0;
//   const newPage = () => {
//     doc.addPage();
//     decoratePage();
//     y = margin + 8;
//   };
//   const ensureSpace = (needed: number) => {
//     if (y + needed > pageHeight - PAGE_BOTTOM_SAFE) newPage();
//   };

//   const sectionHeading = (text: string, ly: number) => {
//     doc.setFillColor(...brand);
//     doc.roundedRect(margin, ly - 12, 4, 15, 1.5, 1.5, "F");
//     doc.setFontSize(13);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...INK);
//     doc.text(text, margin + 12, ly);
//     doc.setFont(undefined as any, "normal");
//     return ly + 23;
//   };

//   // FIXED - genuinely the same CARD_H/MAX_PER_ROW/gap constants and
//   // equal-width-column math eodPdfServer.ts uses for its stat cards,
//   // so every row of cards here lines up pixel-for-pixel the same way
//   // the EOD report's cards do - same card height, same gap, same
//   // left-accent-bar treatment, same label/value/sub typography.
//   const CARD_H = 64;
//   const ROW_GAP = 10;
//   const GAP = 8;

//   const drawStatCard = (
//     x: number,
//     cardY: number,
//     w: number,
//     item: {
//       label: string;
//       value: string;
//       sub?: string;
//       color?: [number, number, number];
//     },
//   ) => {
//     const { label, value, sub, color } = item;
//     doc.setFillColor(...CARD_BG);
//     doc.roundedRect(x, cardY, w, CARD_H, 7, 7, "F");
//     doc.setFillColor(...(color || brand));
//     doc.roundedRect(x, cardY, 4, CARD_H, 2, 2, "F");

//     const textX = x + inset;
//     const textW = w - inset - 10;
//     doc.setFontSize(7.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(truncate(doc, label.toUpperCase(), textW), textX, cardY + 18);
//     doc.setFontSize(15.5);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...(color || INK));
//     doc.text(truncate(doc, value, textW), textX, cardY + 39);
//     if (sub) {
//       doc.setFontSize(7.6);
//       doc.setFont(undefined as any, "bold");
//       doc.setTextColor(...MUTED);
//       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
//     }
//   };

//   // Equal-width row for however many cards are passed - genuinely
//   // the same approach as eodPdfServer.ts's drawStatRow, just without
//   // its MAX_PER_ROW=3 wrap (this report never needs more than 4
//   // cards in a row, and 4 equal columns still read cleanly at A4
//   // width).
//   const drawStatRow = (startY: number, items: any[]) => {
//     const w = (contentWidth - GAP * (items.length - 1)) / items.length;
//     items.forEach((it, idx) =>
//       drawStatCard(margin + idx * (w + GAP), startY, w, it),
//     );
//     return startY + CARD_H + ROW_GAP;
//   };

//   /* ── Header ─────────────────────────────────────────────── */
//   decoratePage();
//   y = 52;
//   const logoSize = 44;
//   if (logo) {
//     try {
//       doc.setFillColor(...CARD_BG);
//       doc.roundedRect(margin - 4, 18, logoSize + 8, logoSize + 8, 8, 8, "F");
//       doc.addImage(logo.dataUrl, logo.format, margin, 22, logoSize, logoSize);
//     } catch {}
//   } else {
//     const initial = (tenantName || "G").trim()[0]?.toUpperCase() || "G";
//     doc.setFillColor(...brand);
//     doc.circle(margin + logoSize / 2, 22 + logoSize / 2, logoSize / 2, "F");
//     doc.setFontSize(21);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(255, 255, 255);
//     doc.text(initial, margin + logoSize / 2, 22 + logoSize / 2 + 7.5, {
//       align: "center",
//     });
//     doc.setFont(undefined as any, "normal");
//   }

//   const titleX = margin + logoSize + 16;
//   doc.setFontSize(19);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...INK);
//   doc.text(truncate(doc, tenantName || "GameOn India", 260), titleX, y - 12);
//   doc.setFontSize(10.5);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...brand);
//   doc.text("Cash Drawer Daily Report", titleX, y + 5);

//   const branchText = branchLabel || "Branch";
//   doc.setFontSize(9);
//   doc.setFont(undefined as any, "bold");
//   const pillW = doc.getTextWidth(branchText) + 22;
//   doc.setFillColor(...brand);
//   doc.roundedRect(contentRight - pillW, 26, pillW, 19, 9.5, 9.5, "F");
//   doc.setTextColor(255, 255, 255);
//   doc.text(branchText, contentRight - pillW / 2, 39, { align: "center" });

//   doc.setFontSize(8.8);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text(dateLabel, contentRight, 58, { align: "right" });

//   y = 88;
//   doc.setDrawColor(...HAIRLINE);
//   doc.setLineWidth(0.6);
//   doc.line(margin, y, contentRight, y);
//   y += 20;

//   // Status pill
//   const statusColor = isClosed ? SUCCESS : WARNING;
//   const statusText = isClosed ? "Day Closed & Reconciled" : "Not Yet Closed";
//   doc.setFillColor(...lightTint(statusColor, 0.1));
//   doc.roundedRect(margin, y, contentWidth, 24, 6, 6, "F");
//   doc.setFillColor(...statusColor);
//   doc.circle(margin + 16, y + 12, 4, "F");
//   doc.setFontSize(9.5);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...statusColor);
//   doc.text(statusText, margin + 26, y + 15.5);
//   y += 38;

//   /* ── Main Cash — genuinely 2 even rows of cards, matching EOD ── */
//   y = sectionHeading("Main Cash", y);
//   y = drawStatRow(y, [
//     { label: "Opening", value: rsAmount(openingMain), color: INK },
//     { label: "Cash Sales", value: rsAmount(cashSalesTotal), color: SUCCESS },
//     {
//       label: "Expenses",
//       value: `- ${rsAmount(expensesFromMain)}`,
//       color: DANGER,
//     },
//     {
//       label: "To Petty",
//       value: `- ${rsAmount(transferredToPetty)}`,
//       color: WARNING,
//     },
//   ]);
//   y = drawStatRow(y, [
//     {
//       label: "Closing Balance (Main)",
//       value: rsAmount(closingMain),
//       color: brand,
//       sub:
//         isClosed && varianceMain != null && Math.abs(varianceMain) >= 0.01
//           ? `Variance: ${varianceMain > 0 ? "+" : ""}${rsAmount(varianceMain)}`
//           : isClosed
//             ? "Counted matched exactly"
//             : "Not yet closed",
//     },
//   ]);
//   y += 14;

//   /* ── NEW (Phase E) - Cash Sales by source. "Cash Sales" above is
//      one lump figure; this breaks it down by WHERE it actually came
//      from - card recharges/reissues, direct sales, or party/booking
//      payments - all three of which feed the same drawer since Phase
//      B. The three rows always sum to exactly the Cash Sales figure
//      above (same ledger rows, grouped one level finer), so this is
//      new visibility, not a second, possibly-disagreeing total. Shown
//      only when there's more than one source today - a branch that
//      only ever takes card recharges in cash gains nothing from a
//      one-row "breakdown" repeating the same number. ──────────── */
//   if (cashSalesBySource && cashSalesBySource.length > 1) {
//     ensureSpace(24 + cashSalesBySource.length * 20 + 14);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Cash Sales — by Source", "Amount"]],
//       body: [
//         ...cashSalesBySource.map((s) => [s.label, rsAmount(s.amount)]),
//         [
//           { content: "Total", styles: { fontStyle: "bold" } },
//           rsAmount(cashSalesTotal),
//         ],
//       ],
//       theme: "plain",
//       styles: {
//         fontSize: 8.4,
//         cellPadding: { top: 5, bottom: 5, left: 10, right: 10 },
//         textColor: MUTED,
//       },
//       headStyles: { ...TABLE_HEAD(brand), fontSize: 8 },
//       columnStyles: { 1: { halign: "right", textColor: INK } },
//       didParseCell: (d) => {
//         if (d.row.index === cashSalesBySource.length) {
//           d.cell.styles.fontStyle = "bold";
//           d.cell.styles.textColor = INK;
//           d.cell.styles.fillColor = CARD_BG;
//         }
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 16;
//   }

//   /* ── Petty Cash — genuinely same alignment language ──────── */
//   y = sectionHeading("Petty Cash", y);
//   y = drawStatRow(y, [
//     { label: "Opening", value: rsAmount(openingPetty), color: INK },
//     {
//       label: "Received from Main",
//       value: `+ ${rsAmount(transferredToPetty)}`,
//       color: SUCCESS,
//     },
//     {
//       label: "Expenses",
//       value: `- ${rsAmount(expensesFromPetty)}`,
//       color: DANGER,
//     },
//   ]);
//   y = drawStatRow(y, [
//     {
//       label: "Closing Balance (Petty)",
//       value: rsAmount(closingPetty),
//       color: brand,
//       sub:
//         isClosed && variancePetty != null && Math.abs(variancePetty) >= 0.01
//           ? `Variance: ${variancePetty > 0 ? "+" : ""}${rsAmount(variancePetty)}`
//           : isClosed
//             ? "Counted matched exactly"
//             : "Not yet closed",
//     },
//   ]);
//   y += 18;

//   /* ── Itemized Expenses — the actual ask ───────────────────── */
//   ensureSpace(80);
//   if (expenseEntries.length > 0) {
//     y = sectionHeading(`Today's Expenses (${expenseEntries.length})`, y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Time", "Account", "Reason", "By", "Amount"]],
//       body: [
//         ...expenseEntries.map((e) => [
//           new Date(e.time).toLocaleTimeString("en-IN", {
//             hour: "2-digit",
//             minute: "2-digit",
//             timeZone: "Asia/Kolkata",
//           }),
//           e.account === "main" ? "Main" : "Petty",
//           e.note,
//           e.performedByName,
//           rsAmount(e.amount),
//         ]),
//         [
//           { content: "Total", colSpan: 4 },
//           rsAmount(expensesFromMain + expensesFromPetty),
//         ],
//       ],
//       theme: "striped",
//       // FIXED - genuinely explicit fixed column widths now (instead
//       // of autoTable's default auto-sizing, which could squeeze or
//       // stretch columns unevenly depending on content length) - Time
//       // and Account stay narrow and left-aligned, Reason/By share the
//       // remaining space, Amount is a fixed right-aligned column -
//       // exactly the predictable, EOD-style table alignment asked for.
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         0: { cellWidth: 55 },
//         1: { cellWidth: 50 },
//         2: { cellWidth: "auto" },
//         3: { cellWidth: 80 },
//         4: { cellWidth: 75, halign: "right" },
//       },
//       didParseCell: (d) => {
//         const rawRow = d.row.raw as any[];
//         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
//           d.cell.styles.fontStyle = "bold";
//           d.cell.styles.fillColor = CARD_BG;
//         }
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   } else {
//     ensureSpace(50);
//     doc.setFillColor(...CARD_BG);
//     doc.roundedRect(margin, y, contentWidth, 34, 7, 7, "F");
//     doc.setFontSize(9.5);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text("No expenses recorded today.", margin + inset, y + 21);
//     doc.setFont(undefined as any, "normal");
//     y += 50;
//   }

//   /* ── Footer ───────────────────────────────────────────────── */
//   const pageCount = (doc.internal as any).getNumberOfPages();
//   for (let p = 1; p <= pageCount; p++) {
//     doc.setPage(p);
//     doc.setDrawColor(...HAIRLINE);
//     doc.setLineWidth(0.6);
//     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
//     doc.setFontSize(7.8);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "Branch"}`,
//       margin,
//       pageHeight - 26,
//     );
//     doc.setFontSize(9);
//     doc.setTextColor(...INK);
//     doc.text(`Page ${p} of ${pageCount}`, contentRight, pageHeight - 26, {
//       align: "right",
//     });
//   }

//   const arrayBuffer = doc.output("arraybuffer");
//   return Buffer.from(arrayBuffer);
// }

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function plainAmount(v: number | null): string {
  if (v == null) return "—";
  return Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}
function rsAmount(v: number | null): string {
  if (v == null) return "—";
  return `Rs. ${plainAmount(v)}`;
}

const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
const INK: [number, number, number] = [20, 23, 31];
const MUTED: [number, number, number] = [78, 84, 98];
const HAIRLINE: [number, number, number] = [220, 221, 228];
const SUCCESS: [number, number, number] = [15, 138, 66];
const DANGER: [number, number, number] = [200, 30, 30];
const WARNING: [number, number, number] = [180, 95, 6];
const PAGE_BOTTOM_SAFE = 60;

function hexToRgb(hex?: string | null): [number, number, number] | null {
  if (!hex) return null;
  const m = hex.replace("#", "");
  const bigint = parseInt(m, 16);
  if (isNaN(bigint)) return null;
  return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
}
function lightTint(
  rgb: [number, number, number],
  t = 0.08,
): [number, number, number] {
  return rgb.map((c) => Math.round(255 - t * (255 - c))) as [
    number,
    number,
    number,
  ];
}
function darkenTint(
  rgb: [number, number, number],
  t = 0.2,
): [number, number, number] {
  return rgb.map((c) => Math.round(c * (1 - t))) as [number, number, number];
}

async function fetchImageAsDataUrl(
  url?: string | null,
): Promise<{ dataUrl: string; format: string } | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const contentType = res.headers.get("content-type") || "image/png";
    const format = contentType.includes("png")
      ? "PNG"
      : contentType.includes("webp")
        ? "WEBP"
        : "JPEG";
    return { dataUrl: `data:${contentType};base64,${base64}`, format };
  } catch (err) {
    console.warn("[Cash Drawer PDF] Logo could not be loaded", err);
    return null;
  }
}

function truncate(doc: jsPDF, text: string, maxWidth: number): string {
  let s = String(text);
  if (doc.getTextWidth(s) <= maxWidth) return s;
  while (s.length > 1 && doc.getTextWidth(s + "…") > maxWidth) {
    s = s.slice(0, -1);
  }
  return s + "…";
}

const TABLE_HEAD = (dark: [number, number, number]) => ({
  fillColor: dark,
  textColor: 255,
  fontSize: 8.6,
  fontStyle: "bold" as const,
  valign: "middle" as const,
});

export interface ExpenseEntry {
  time: Date | string;
  account: "main" | "petty";
  amount: number;
  note: string;
  performedByName: string;
  // NEW - set only for an edited expense.
  edit?: {
    count: number;
    editorName: string | null;
    editedAt: Date | string | null;
    remarks: string | null;
    wasAmount: number | null;
    changes: string[];
  } | null;
}

export interface CashDrawerPdfInput {
  tenantName: string;
  tenantLogoUrl?: string | null;
  tenantColor?: string | null;
  dateLabel: string;
  branchLabel: string;
  openingMain: number | null;
  closingMain: number | null;
  openingPetty: number | null;
  closingPetty: number | null;
  cashSalesTotal: number;
  // NEW (Phase E) - where today's cash sales actually came from (card
  // recharges/reissues, direct sales, party/booking payments). Always
  // sums to exactly cashSalesTotal - same ledger rows, grouped one
  // level finer. Optional so a caller on an older contract (or a
  // zero-cash day) doesn't need to supply it.
  cashSalesBySource?: { sourceType: string; label: string; amount: number }[];
  expensesFromMain: number;
  expensesFromPetty: number;
  transferredToPetty: number;
  // NEW (optional) - manual "Add Cash" / removals that day, signed
  manualAdjustmentMain?: number;
  manualAdjustmentPetty?: number;
  // Store-to-store cash handover (optional so older callers keep working)
  handoverSent?: number;
  handoverReceived?: number;
  handoverReturned?: number;
  expenseEntries: ExpenseEntry[];
  isClosed: boolean;
  varianceMain: number | null;
  variancePetty: number | null;
}

export async function buildCashDrawerPdfBuffer(
  input: CashDrawerPdfInput,
): Promise<Buffer> {
  const {
    tenantName,
    tenantLogoUrl,
    tenantColor,
    dateLabel,
    branchLabel,
    openingMain,
    closingMain,
    openingPetty,
    closingPetty,
    cashSalesTotal,
    cashSalesBySource,
    expensesFromMain,
    expensesFromPetty,
    transferredToPetty,
    manualAdjustmentMain = 0,
    manualAdjustmentPetty = 0,
    handoverSent = 0,
    handoverReceived = 0,
    handoverReturned = 0,
    expenseEntries,
    isClosed,
    varianceMain,
    variancePetty,
  } = input;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentRight = pageWidth - margin;
  const contentWidth = pageWidth - margin * 2;
  const inset = 14;

  const brand = hexToRgb(tenantColor) || BRAND_DEFAULT;
  const brandDark = darkenTint(brand, 0.25);
  const CARD_BG = lightTint(brand, 0.07);

  const logo = await fetchImageAsDataUrl(tenantLogoUrl);

  const decoratePage = () => {
    doc.setFillColor(...brand);
    doc.rect(0, 0, pageWidth, 6, "F");
    doc.setFillColor(...brandDark);
    doc.rect(0, 0, pageWidth, 2, "F");
  };

  let y = 0;
  const newPage = () => {
    doc.addPage();
    decoratePage();
    y = margin + 8;
  };
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - PAGE_BOTTOM_SAFE) newPage();
  };

  const sectionHeading = (text: string, ly: number) => {
    doc.setFillColor(...brand);
    doc.roundedRect(margin, ly - 12, 4, 15, 1.5, 1.5, "F");
    doc.setFontSize(13);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...INK);
    doc.text(text, margin + 12, ly);
    doc.setFont(undefined as any, "normal");
    return ly + 23;
  };

  // FIXED - genuinely the same CARD_H/MAX_PER_ROW/gap constants and
  // equal-width-column math eodPdfServer.ts uses for its stat cards,
  // so every row of cards here lines up pixel-for-pixel the same way
  // the EOD report's cards do - same card height, same gap, same
  // left-accent-bar treatment, same label/value/sub typography.
  const CARD_H = 64;
  const ROW_GAP = 10;
  const GAP = 8;

  const drawStatCard = (
    x: number,
    cardY: number,
    w: number,
    item: {
      label: string;
      value: string;
      sub?: string;
      color?: [number, number, number];
    },
  ) => {
    const { label, value, sub, color } = item;
    doc.setFillColor(...CARD_BG);
    doc.roundedRect(x, cardY, w, CARD_H, 7, 7, "F");
    doc.setFillColor(...(color || brand));
    doc.roundedRect(x, cardY, 4, CARD_H, 2, 2, "F");

    const textX = x + inset;
    const textW = w - inset - 10;
    doc.setFontSize(7.6);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...MUTED);
    doc.text(truncate(doc, label.toUpperCase(), textW), textX, cardY + 18);
    doc.setFontSize(15.5);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...(color || INK));
    doc.text(truncate(doc, value, textW), textX, cardY + 39);
    if (sub) {
      doc.setFontSize(7.6);
      doc.setFont(undefined as any, "bold");
      doc.setTextColor(...MUTED);
      doc.text(truncate(doc, sub, textW), textX, cardY + 54);
    }
  };

  // Equal-width row for however many cards are passed - genuinely
  // the same approach as eodPdfServer.ts's drawStatRow, just without
  // its MAX_PER_ROW=3 wrap (this report never needs more than 4
  // cards in a row, and 4 equal columns still read cleanly at A4
  // width).
  const drawStatRow = (startY: number, items: any[]) => {
    const w = (contentWidth - GAP * (items.length - 1)) / items.length;
    items.forEach((it, idx) =>
      drawStatCard(margin + idx * (w + GAP), startY, w, it),
    );
    return startY + CARD_H + ROW_GAP;
  };

  /* ── Header ─────────────────────────────────────────────── */
  decoratePage();
  y = 52;
  const logoSize = 44;
  if (logo) {
    try {
      doc.setFillColor(...CARD_BG);
      doc.roundedRect(margin - 4, 18, logoSize + 8, logoSize + 8, 8, 8, "F");
      doc.addImage(logo.dataUrl, logo.format, margin, 22, logoSize, logoSize);
    } catch {}
  } else {
    const initial = (tenantName || "G").trim()[0]?.toUpperCase() || "G";
    doc.setFillColor(...brand);
    doc.circle(margin + logoSize / 2, 22 + logoSize / 2, logoSize / 2, "F");
    doc.setFontSize(21);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(255, 255, 255);
    doc.text(initial, margin + logoSize / 2, 22 + logoSize / 2 + 7.5, {
      align: "center",
    });
    doc.setFont(undefined as any, "normal");
  }

  const titleX = margin + logoSize + 16;
  doc.setFontSize(19);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...INK);
  doc.text(truncate(doc, tenantName || "GameOn India", 260), titleX, y - 12);
  doc.setFontSize(10.5);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...brand);
  doc.text("Cash Drawer Daily Report", titleX, y + 5);

  const branchText = branchLabel || "Branch";
  doc.setFontSize(9);
  doc.setFont(undefined as any, "bold");
  const pillW = doc.getTextWidth(branchText) + 22;
  doc.setFillColor(...brand);
  doc.roundedRect(contentRight - pillW, 26, pillW, 19, 9.5, 9.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.text(branchText, contentRight - pillW / 2, 39, { align: "center" });

  doc.setFontSize(8.8);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...MUTED);
  doc.text(dateLabel, contentRight, 58, { align: "right" });

  y = 88;
  doc.setDrawColor(...HAIRLINE);
  doc.setLineWidth(0.6);
  doc.line(margin, y, contentRight, y);
  y += 20;

  // Status pill
  const statusColor = isClosed ? SUCCESS : WARNING;
  const statusText = isClosed ? "Day Closed & Reconciled" : "Not Yet Closed";
  doc.setFillColor(...lightTint(statusColor, 0.1));
  doc.roundedRect(margin, y, contentWidth, 24, 6, 6, "F");
  doc.setFillColor(...statusColor);
  doc.circle(margin + 16, y + 12, 4, "F");
  doc.setFontSize(9.5);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...statusColor);
  doc.text(statusText, margin + 26, y + 15.5);
  y += 38;

  /* ── Main Cash — genuinely 2 even rows of cards, matching EOD ── */
  y = sectionHeading("Main Cash", y);
  y = drawStatRow(y, [
    { label: "Opening", value: rsAmount(openingMain), color: INK },
    { label: "Cash Sales", value: rsAmount(cashSalesTotal), color: SUCCESS },
    {
      label: "Expenses",
      value: `- ${rsAmount(expensesFromMain)}`,
      color: DANGER,
    },
    // net: negative means petty cash was moved back to main
    transferredToPetty >= 0
      ? {
          label: "To Petty",
          value: `- ${rsAmount(transferredToPetty)}`,
          color: WARNING,
        }
      : {
          label: "Back from Petty",
          value: `+ ${rsAmount(Math.abs(transferredToPetty))}`,
          color: SUCCESS,
        },
  ]);
  if (Math.abs(manualAdjustmentMain) > 0.004) {
    y = drawStatRow(y, [
      {
        label: "Cash Added/Removed (manual)",
        value: `${manualAdjustmentMain >= 0 ? "+" : "-"} ${rsAmount(Math.abs(manualAdjustmentMain))}`,
        color: manualAdjustmentMain >= 0 ? SUCCESS : DANGER,
      },
    ]);
  }
  if (handoverSent > 0 || handoverReceived > 0 || handoverReturned > 0) {
    y = drawStatRow(y, [
      ...(handoverSent > 0
        ? [
            {
              label: "Cash Sent (Handover)",
              value: `- ${rsAmount(handoverSent)}`,
              color: DANGER,
            },
          ]
        : []),
      ...(handoverReceived > 0
        ? [
            {
              label: "Cash Received (Handover)",
              value: `+ ${rsAmount(handoverReceived)}`,
              color: SUCCESS,
            },
          ]
        : []),
      ...(handoverReturned > 0
        ? [
            {
              label: "Handover Returned",
              value: `+ ${rsAmount(handoverReturned)}`,
              color: SUCCESS,
            },
          ]
        : []),
    ]);
  }
  y = drawStatRow(y, [
    {
      label: "Closing Balance (Main)",
      value: rsAmount(closingMain),
      color: brand,
      sub:
        isClosed && varianceMain != null && Math.abs(varianceMain) >= 0.01
          ? `Variance: ${varianceMain > 0 ? "+" : ""}${rsAmount(varianceMain)}`
          : isClosed
            ? "Counted matched exactly"
            : "Not yet closed",
    },
  ]);
  y += 14;

  /* ── NEW (Phase E) - Cash Sales by source. "Cash Sales" above is
     one lump figure; this breaks it down by WHERE it actually came
     from - card recharges/reissues, direct sales, or party/booking
     payments - all three of which feed the same drawer since Phase
     B. The three rows always sum to exactly the Cash Sales figure
     above (same ledger rows, grouped one level finer), so this is
     new visibility, not a second, possibly-disagreeing total. Shown
     only when there's more than one source today - a branch that
     only ever takes card recharges in cash gains nothing from a
     one-row "breakdown" repeating the same number. ──────────── */
  if (cashSalesBySource && cashSalesBySource.length > 1) {
    ensureSpace(24 + cashSalesBySource.length * 20 + 14);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Cash Sales — by Source", "Amount"]],
      body: [
        ...cashSalesBySource.map((s) => [s.label, rsAmount(s.amount)]),
        [
          { content: "Total", styles: { fontStyle: "bold" } },
          rsAmount(cashSalesTotal),
        ],
      ],
      theme: "plain",
      styles: {
        fontSize: 8.4,
        cellPadding: { top: 5, bottom: 5, left: 10, right: 10 },
        textColor: MUTED,
      },
      headStyles: { ...TABLE_HEAD(brand), fontSize: 8 },
      columnStyles: { 1: { halign: "right", textColor: INK } },
      didParseCell: (d) => {
        if (d.row.index === cashSalesBySource.length) {
          d.cell.styles.fontStyle = "bold";
          d.cell.styles.textColor = INK;
          d.cell.styles.fillColor = CARD_BG;
        }
      },
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 16;
  }

  /* ── Petty Cash — genuinely same alignment language ──────── */
  y = sectionHeading("Petty Cash", y);
  y = drawStatRow(y, [
    { label: "Opening", value: rsAmount(openingPetty), color: INK },
    transferredToPetty >= 0
      ? {
          label: "Received from Main",
          value: `+ ${rsAmount(transferredToPetty)}`,
          color: SUCCESS,
        }
      : {
          label: "Moved back to Main",
          value: `- ${rsAmount(Math.abs(transferredToPetty))}`,
          color: DANGER,
        },
    {
      label: "Expenses",
      value: `- ${rsAmount(expensesFromPetty)}`,
      color: DANGER,
    },
    ...(Math.abs(manualAdjustmentPetty) > 0.004
      ? [
          {
            label: "Cash Added/Removed (manual)",
            value: `${manualAdjustmentPetty >= 0 ? "+" : "-"} ${rsAmount(Math.abs(manualAdjustmentPetty))}`,
            color: manualAdjustmentPetty >= 0 ? SUCCESS : DANGER,
          },
        ]
      : []),
  ]);
  y = drawStatRow(y, [
    {
      label: "Closing Balance (Petty)",
      value: rsAmount(closingPetty),
      color: brand,
      sub:
        isClosed && variancePetty != null && Math.abs(variancePetty) >= 0.01
          ? `Variance: ${variancePetty > 0 ? "+" : ""}${rsAmount(variancePetty)}`
          : isClosed
            ? "Counted matched exactly"
            : "Not yet closed",
    },
  ]);
  y += 18;

  /* ── Itemized Expenses — the actual ask ───────────────────── */
  ensureSpace(80);
  if (expenseEntries.length > 0) {
    y = sectionHeading(`Today's Expenses (${expenseEntries.length})`, y);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Time", "Account", "Reason", "By", "Amount"]],
      body: [
        ...expenseEntries.map((e) => [
          new Date(e.time).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Kolkata",
          }),
          e.account === "main" ? "Main" : "Petty",
          // An edited expense is ONE row: the corrected figures, an
          // [EDITED] tag, and what it was before.
          e.edit
            ? `${e.note}  [EDITED]\n${
                e.edit.changes.length
                  ? `Changed - ${e.edit.changes
                      .join("  |  ")
                      .replace(/\u2192/g, "->")
                      .replace(/\u20B9/g, "Rs ")}`
                  : "Details were corrected"
              }${e.edit.editorName ? `\nEdited by ${e.edit.editorName}` : ""}${
                e.edit.remarks ? ` - "${e.edit.remarks}"` : ""
              }`
            : e.note,
          e.performedByName,
          rsAmount(e.amount),
        ]),
        [
          { content: "Total", colSpan: 4 },
          rsAmount(expensesFromMain + expensesFromPetty),
        ],
      ],
      theme: "striped",
      // FIXED - genuinely explicit fixed column widths now (instead
      // of autoTable's default auto-sizing, which could squeeze or
      // stretch columns unevenly depending on content length) - Time
      // and Account stay narrow and left-aligned, Reason/By share the
      // remaining space, Amount is a fixed right-aligned column -
      // exactly the predictable, EOD-style table alignment asked for.
      styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: {
        0: { cellWidth: 55 },
        1: { cellWidth: 50 },
        2: { cellWidth: "auto" },
        3: { cellWidth: 80 },
        4: { cellWidth: 75, halign: "right" },
      },
      didParseCell: (d) => {
        const rawRow = d.row.raw as any[];
        if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
          d.cell.styles.fontStyle = "bold";
          d.cell.styles.fillColor = CARD_BG;
        }
      },
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 20;
  } else {
    ensureSpace(50);
    doc.setFillColor(...CARD_BG);
    doc.roundedRect(margin, y, contentWidth, 34, 7, 7, "F");
    doc.setFontSize(9.5);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...MUTED);
    doc.text("No expenses recorded today.", margin + inset, y + 21);
    doc.setFont(undefined as any, "normal");
    y += 50;
  }

  /* ── Footer ───────────────────────────────────────────────── */
  const pageCount = (doc.internal as any).getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(...HAIRLINE);
    doc.setLineWidth(0.6);
    doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
    doc.setFontSize(7.8);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...MUTED);
    doc.text(
      `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "Branch"}`,
      margin,
      pageHeight - 26,
    );
    doc.setFontSize(9);
    doc.setTextColor(...INK);
    doc.text(`Page ${p} of ${pageCount}`, contentRight, pageHeight - 26, {
      align: "right",
    });
  }

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
