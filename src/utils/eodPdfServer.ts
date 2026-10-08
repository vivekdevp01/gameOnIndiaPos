// import jsPDF from "jspdf";
// import autoTable from "jspdf-autotable";

// function plainAmount(v: number): string {
//   return Number(v ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// }
// function rsAmount(v: number): string {
//   return `Rs. ${plainAmount(v)}`;
// }
// // NEW - keeps up to 2 decimals. Used only where a table shows
// // original / discount / charged side by side: rounding each to whole
// // rupees there can make the three columns visibly fail to add up.
// function rsAmountDec(v: number): string {
//   return `Rs. ${Number(v ?? 0).toLocaleString("en-IN", {
//     minimumFractionDigits: Number.isInteger(Number(v ?? 0)) ? 0 : 2,
//     maximumFractionDigits: 2,
//   })}`;
// }

// const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// const INK: [number, number, number] = [20, 23, 31];
// const MUTED: [number, number, number] = [78, 84, 98];
// const LINE: [number, number, number] = [214, 214, 226];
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
//     if (!res.ok) {
//       console.warn(
//         `[EOD PDF] Logo fetch failed: HTTP ${res.status} for ${url}`,
//       );
//       return null;
//     }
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
//     console.warn(
//       `[EOD PDF] Logo could not be loaded (likely a CORS/network issue on the logo's host). URL: ${url}`,
//       err,
//     );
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

// // NEW - header cell with explicit alignment, so a right-aligned
// // number column gets a right-aligned header too (autoTable otherwise
// // leaves the header text left-aligned above right-aligned values).
// const H = (label: string, align: "left" | "center" | "right" = "left") => ({
//   content: label,
//   styles: { halign: align },
// });

// export interface EODPdfInput {
//   tenantName: string;
//   tenantLogoUrl?: string | null;
//   tenantColor?: string | null;
//   dateRangeLabel: string;
//   branchLabel: string;
//   data: any; // the exact shape eod.service.ts's getEODSummary returns
// }

// export async function buildEODPdfBuffer(input: EODPdfInput): Promise<Buffer> {
//   const {
//     tenantName,
//     tenantLogoUrl,
//     tenantColor,
//     dateRangeLabel,
//     branchLabel,
//     data,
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

//   // Any table row whose first cell spans columns (subtotal / total
//   // rows) gets bold text on the tinted card background - one shared
//   // rule so every table in this report styles its totals the same way.
//   const styleSpanRows = (d: any) => {
//     const rawRow = d.row.raw as any[];
//     if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
//       d.cell.styles.fontStyle = "bold";
//       d.cell.styles.fillColor = CARD_BG;
//     }
//   };
//   // Same idea for tables whose last row is a plain "Total" row.
//   const styleLastRow = (bodyLen: number) => (d: any) => {
//     if (d.section === "body" && d.row.index === bodyLen - 1) {
//       d.cell.styles.fontStyle = "bold";
//       d.cell.styles.fillColor = CARD_BG;
//     }
//   };

//   const CARD_H = 64;
//   const ROW_GAP = 10;
//   const MAX_PER_ROW = 3;

//   const drawStatCard = (
//     x: number,
//     cardY: number,
//     w: number,
//     item: {
//       label: string;
//       value: string | number;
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
//     doc.text(truncate(doc, String(value), textW), textX, cardY + 39);

//     if (sub) {
//       doc.setFontSize(7.6);
//       doc.setFont(undefined as any, "bold");
//       doc.setTextColor(...MUTED);
//       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
//     }
//   };

//   const statRowsHeight = (itemCount: number) => {
//     const rows = Math.ceil(itemCount / MAX_PER_ROW);
//     return rows * (CARD_H + ROW_GAP);
//   };

//   const drawStatRow = (startY: number, items: any[]) => {
//     let localY = startY;
//     const gap = 8;
//     for (let i = 0; i < items.length; i += MAX_PER_ROW) {
//       const rowItems = items.slice(i, i + MAX_PER_ROW);
//       if (localY + CARD_H > pageHeight - PAGE_BOTTOM_SAFE) {
//         newPage();
//         localY = y;
//       }
//       const w = (contentWidth - gap * (rowItems.length - 1)) / rowItems.length;
//       rowItems.forEach((it, idx) =>
//         drawStatCard(margin + idx * (w + gap), localY, w, it),
//       );
//       localY += CARD_H + ROW_GAP;
//     }
//     y = localY + 10;
//     return y;
//   };

//   const sectionHeadingWithRows = (text: string, itemCounts: number[]) => {
//     const rowsHeight = itemCounts.reduce(
//       (sum, count) => sum + statRowsHeight(count),
//       0,
//     );
//     ensureSpace(23 + rowsHeight);
//     y = sectionHeading(text, y);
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
//     } catch (err) {
//       console.warn("[EOD PDF] jsPDF rejected the logo image data", err);
//     }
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
//   doc.text("Daily Sale / End of Day Report", titleX, y + 5);

//   const branchText = branchLabel || "All Branches";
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
//   doc.text(dateRangeLabel, contentRight, 58, { align: "right" });

//   y = 88;
//   doc.setDrawColor(...HAIRLINE);
//   doc.setLineWidth(0.6);
//   doc.line(margin, y, contentRight, y);
//   y += 26;

//   /* ── Hero: NET Collection primary, Gross secondary ────────── */
//   const heroH = 78;
//   const netW = contentWidth * 0.6;
//   const grossW = contentWidth - netW - 12;

//   const hasReversal = data.financial.moneySaleReversedTotal > 0;
//   doc.setFillColor(
//     ...(hasReversal ? lightTint(WARNING, 0.1) : lightTint(SUCCESS, 0.08)),
//   );
//   doc.roundedRect(margin, y, netW, heroH, 8, 8, "F");
//   doc.setFillColor(...(hasReversal ? WARNING : SUCCESS));
//   doc.roundedRect(margin, y, 5, heroH, 2.5, 2.5, "F");

//   doc.setFontSize(9);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text("NET COLLECTION", margin + inset + 4, y + 22);
//   doc.setFontSize(26);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...(hasReversal ? WARNING : SUCCESS));
//   doc.text(
//     rsAmount(data.financial.netTotalCollection),
//     margin + inset + 4,
//     y + 50,
//   );
//   doc.setFontSize(8.4);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...(hasReversal ? WARNING : MUTED));
//   doc.text(
//     hasReversal
//       ? truncate(
//           doc,
//           `After ${rsAmount(data.financial.moneySaleReversedTotal)} reversed (${data.financial.moneySaleReversedCount} txns)`,
//           netW - inset * 2 - 4,
//         )
//       : "No sale reversals today — this is your final figure",
//     margin + inset + 4,
//     y + 66,
//   );
//   doc.setFont(undefined as any, "normal");

//   const grossX = margin + netW + 12;
//   doc.setFillColor(...CARD_BG);
//   doc.roundedRect(grossX, y, grossW, heroH, 8, 8, "F");
//   doc.setFontSize(8);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text("GROSS (before deductions)", grossX + inset, y + 20);
//   doc.setFontSize(17);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...brand);
//   doc.text(rsAmount(data.financial.totalCollection), grossX + inset, y + 42);
//   doc.setFont(undefined as any, "normal");

//   if (data.comparison?.changePct != null) {
//     doc.setFontSize(7.6);
//     doc.setFont(undefined as any, "bold");
//     const up = data.comparison.changePct >= 0;
//     doc.setTextColor(...(up ? SUCCESS : DANGER));
//     doc.text(
//       `${up ? "+" : "-"}${Math.abs(data.comparison.changePct)}% vs previous`,
//       grossX + inset,
//       y + 60,
//     );
//     doc.setFont(undefined as any, "normal");
//   }

//   y += heroH + 22;

//   /* ── Collection by Source ────────────────────────────────── */
//   sectionHeadingWithRows("Collection by Source", [2]);
//   const src = data.financial.bySource;
//   drawStatRow(y, [
//     {
//       label: "In-Store (Cashier)",
//       value: rsAmount(src.store.amount),
//       sub: `${src.store.count} transactions`,
//       color: INK,
//     },
//     {
//       label: "App",
//       value: rsAmount(src.online.amount),
//       sub: `${src.online.count} transactions`,
//       color: brand,
//     },
//   ]);

//   /* ── NEW - New Card Issue vs Recharge ─────────────────────── */
//   // The two always add up to the Card Collection total (they are the
//   // same money, just sliced by "was this the card's first recharge
//   // ever"). Skipped entirely if the backend didn't send the split.
//   const kindData = data.financial.cardCollection?.byKind;
//   if (kindData) {
//     sectionHeadingWithRows("New Card Issue vs Recharge", [3]);
//     drawStatRow(y, [
//       {
//         label: "New Card Issue",
//         value: rsAmount(kindData.newCard.netAmount),
//         sub: `${kindData.newCard.netCount} cards • ${kindData.newCard.sharePct}% of card sales`,
//         color: brand,
//       },
//       {
//         label: "Recharge (existing cards)",
//         value: rsAmount(kindData.recharge.netAmount),
//         sub: `${kindData.recharge.netCount} recharges • ${kindData.recharge.sharePct}% of card sales`,
//         color: SUCCESS,
//       },
//       {
//         label: "Total Card Collection (net)",
//         value: rsAmount(data.financial.cardCollection.total),
//         sub: `${kindData.newCard.netCount + kindData.recharge.netCount} transactions`,
//         color: INK,
//       },
//     ]);

//     const kbm = data.financial.cardCollection.byKindAndMode;
//     const kindModes = [
//       ...new Set([
//         ...Object.keys(kbm?.newCard ?? {}),
//         ...Object.keys(kbm?.recharge ?? {}),
//       ]),
//     ];
//     if (kindModes.length > 0) {
//       let totNew = 0;
//       let totRech = 0;
//       const kindRows = kindModes.map((m) => {
//         const n = kbm?.newCard?.[m]?.netAmount ?? 0;
//         const r = kbm?.recharge?.[m]?.netAmount ?? 0;
//         totNew += n;
//         totRech += r;
//         return [m, rsAmount(n), rsAmount(r), rsAmount(n + r)];
//       });
//       kindRows.push([
//         "Total",
//         rsAmount(totNew),
//         rsAmount(totRech),
//         rsAmount(totNew + totRech),
//       ]);
//       ensureSpace(40 + kindRows.length * 22);
//       autoTable(doc, {
//         startY: y,
//         margin: { left: margin, right: margin },
//         head: [
//           [
//             H("Payment Mode"),
//             H("New Card Issue", "right"),
//             H("Recharge", "right"),
//             H("Total", "right"),
//           ],
//         ],
//         body: kindRows,
//         theme: "striped",
//         styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//         headStyles: TABLE_HEAD(brand),
//         columnStyles: {
//           1: { halign: "right" },
//           2: { halign: "right" },
//           3: { halign: "right" },
//         },
//         didParseCell: styleLastRow(kindRows.length),
//         willDrawPage: decoratePage,
//       });
//       y = (doc as any).lastAutoTable.finalY + 20;
//     }
//   }

//   /* ── Collection by Payment Mode ─────────────────────────── */
//   ensureSpace(140);
//   y = sectionHeading("Collection by Payment Mode", y);
//   const modeBody = (
//     obj: Record<string, { grossCount: number; netAmount: number }>,
//   ) =>
//     Object.entries(obj).map(([mode, v]) => [
//       mode,
//       String(v.grossCount),
//       rsAmount(v.netAmount),
//     ]);
//   const cardModeRows = modeBody(data.financial.cardCollection.byMode);
//   const directModeRows = modeBody(data.financial.directSale.byMode);

//   const tableStartY = y;
//   autoTable(doc, {
//     startY: tableStartY,
//     margin: { left: margin, right: pageWidth / 2 + 6 },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Card Collection", "Count", "Amount"]],
//     body: cardModeRows.length
//       ? [
//           ...cardModeRows,
//           ["Total", "", rsAmount(data.financial.cardCollection.total)],
//         ]
//       : [["No card collection today", "", "Rs. 0"]],
//     theme: "plain",
//     styles: {
//       cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
//       fontSize: 8.6,
//       textColor: INK,
//       fontStyle: "bold",
//     },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     didParseCell: (d) => {
//       if (d.row.index === cardModeRows.length && cardModeRows.length)
//         d.cell.styles.fontStyle = "bold";
//     },
//     willDrawPage: decoratePage,
//   });
//   const leftFinalY = (doc as any).lastAutoTable.finalY;

//   autoTable(doc, {
//     startY: tableStartY,
//     margin: { left: pageWidth / 2 + 6, right: margin },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Direct Sale", "Count", "Amount"]],
//     body: directModeRows.length
//       ? [
//           ...directModeRows,
//           ["Total", "", rsAmount(data.financial.directSale.total)],
//         ]
//       : [["No direct sale today", "", "Rs. 0"]],
//     theme: "plain",
//     styles: {
//       cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
//       fontSize: 8.6,
//       textColor: INK,
//       fontStyle: "bold",
//     },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const rightFinalY = (doc as any).lastAutoTable.finalY;

//   y = Math.max(leftFinalY, rightFinalY) + 20;

//   /* ── Direct Sale Breakdown (Inventory / Redemption /
//      Card Reissue), item-wise ───────────────────────────────── */
//   const lineItems: any[] = data.financial.directSale?.lineItems ?? [];
//   if (lineItems.length > 0) {
//     const categoryLabel: Record<string, string> = {
//       inventory: "Inventory",
//       redemption: "Redemption",
//       reissue: "Card Reissue (Lost Card)",
//     };
//     const categoryOrder = ["inventory", "redemption", "reissue"];
//     const rows: any[] = [];
//     for (const cat of categoryOrder) {
//       const items = lineItems.filter((l) => l.category === cat);
//       if (items.length === 0) continue;
//       const subtotal = items.reduce((s, i) => s + i.amount, 0);
//       for (const it of items) {
//         rows.push([
//           it.itemName,
//           categoryLabel[cat],
//           it.mode,
//           `x ${it.qty}`,
//           rsAmount(it.amount),
//         ]);
//       }
//       rows.push([
//         { content: `Subtotal — ${categoryLabel[cat]}`, colSpan: 4 },
//         rsAmount(subtotal),
//       ]);
//     }

//     ensureSpace(80);
//     y = sectionHeading("Direct Sale Breakdown", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Item", "Category", "Mode", "Qty", "Amount"]],
//       body: rows,
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         3: { halign: "right" },
//         4: { halign: "right" },
//       },
//       didParseCell: styleSpanRows,
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Quick Payment + Package Breakdown ──────────────────── */
//   ensureSpace(110);
//   y = sectionHeading("Quick Payment & Package Sales", y);
//   const qpStartY = y;
//   autoTable(doc, {
//     startY: qpStartY,
//     margin: { left: margin, right: pageWidth / 2 + 6 },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Amount", "Count", "Total"]],
//     body: data.financial.quickPayment?.length
//       ? data.financial.quickPayment.map((r: any) => [
//           rsAmount(r.amount),
//           `x ${r.count}`,
//           rsAmount(r.total),
//         ])
//       : [["No recharges today", "", "Rs. 0"]],
//     theme: "striped",
//     styles: { fontSize: 8.3, textColor: INK },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const qpLeftFinalY = (doc as any).lastAutoTable.finalY;

//   autoTable(doc, {
//     startY: qpStartY,
//     margin: { left: pageWidth / 2 + 6, right: margin },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Package", "Sold", "Amount"]],
//     body: data.financial.packageBreakdown?.length
//       ? data.financial.packageBreakdown.map((p: any) => [
//           p.packageName,
//           `x ${p.count}`,
//           rsAmount(p.total),
//         ])
//       : [["No packages sold today", "", "Rs. 0"]],
//     theme: "striped",
//     styles: { fontSize: 8.3, textColor: INK },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const qpRightFinalY = (doc as any).lastAutoTable.finalY;

//   y = Math.max(qpLeftFinalY, qpRightFinalY) + 20;

//   /* ── NEW - Product Breakdown (what was sold, split New Card Issue
//      vs Recharge, with qty) ──────────────────────────────────── */
//   const pb = data.financial.productBreakdown;
//   const pLines: any[] = pb?.lines ?? [];
//   if (pLines.length > 0) {
//     const kinds = [
//       { key: "new_card", label: "New Card Issue", tot: pb.totals?.newCard },
//       { key: "recharge", label: "Recharge", tot: pb.totals?.recharge },
//     ];
//     const pRows: any[] = [];
//     for (const k of kinds) {
//       const items = pLines.filter((l) => l.kind === k.key);
//       if (items.length === 0) continue;
//       for (const it of items) {
//         // "12 (-1)" = 12 sold net, 1 more was sold and then reversed
//         const qtyText =
//           it.reversedQty > 0
//             ? `${it.netQty} (-${it.reversedQty})`
//             : String(it.netQty);
//         pRows.push([
//           it.name,
//           it.discountPct > 0 ? `${it.discountPct}%` : "—",
//           rsAmount(it.unitAmount),
//           qtyText,
//           rsAmount(it.netAmount),
//         ]);
//       }
//       pRows.push([
//         { content: `Total — ${k.label}`, colSpan: 3 },
//         String(k.tot?.qty ?? 0),
//         rsAmount(k.tot?.amount ?? 0),
//       ]);
//     }
//     ensureSpace(80);
//     y = sectionHeading("Product Breakdown", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Product"),
//           H("Discount", "center"),
//           H("Rate", "right"),
//           H("Qty", "right"),
//           H("Amount", "right"),
//         ],
//       ],
//       body: pRows,
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "center" },
//         2: { halign: "right" },
//         3: { halign: "right" },
//         4: { halign: "right" },
//       },
//       didParseCell: styleSpanRows,
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Adjustments & Fees ──────────────────────────────────── */
//   sectionHeadingWithRows("Adjustments & Fees", [3, 3]);
//   drawStatRow(y, [
//     {
//       label: "Money Reversals",
//       value: rsAmount(data.financial.moneySaleReversedTotal),
//       sub: `${data.financial.moneySaleReversedCount} transactions`,
//       color: DANGER,
//     },
//     {
//       label: "Game Reversals",
//       value: rsAmount(data.financial.gameReversalTotal),
//       sub: `${data.financial.gameReversalCount} sessions`,
//       color: [234, 88, 12] as any,
//     },
//     {
//       label: "Refunds",
//       value: rsAmount(data.financial.refundTotal),
//       color: WARNING,
//     },
//   ]);
//   drawStatRow(y, [
//     {
//       label: "Reissue Fees",
//       value: rsAmount(data.financial.reissueFeeTotal),
//       color: INK,
//     },
//     {
//       label: "Discounts Given",
//       value: rsAmount(data.financial.discounts.total),
//       sub: `${data.financial.discounts.count} used`,
//       color: SUCCESS,
//     },
//     {
//       label: "Split Payments",
//       value: rsAmount(data.financial.splitTender.total),
//       sub: `${data.financial.splitTender.count} transactions`,
//       color: INK,
//     },
//   ]);

//   /* ── NEW - Discount Breakdown (only on days a discount was
//      actually given) ─────────────────────────────────────────── */
//   const disc = data.financial.discountBreakdown;
//   if (disc?.hasDiscounts && disc.rows?.length) {
//     const dRows: any[] = disc.rows.map((r: any) => [
//       `${r.discountPct}%`,
//       r.cashierName,
//       String(r.count),
//       rsAmountDec(r.originalAmount),
//       rsAmountDec(r.discountAmount),
//       rsAmountDec(r.chargedAmount),
//     ]);
//     dRows.push([
//       { content: "Total", colSpan: 2, styles: { halign: "left" } },
//       String(disc.totals.count),
//       rsAmountDec(disc.totals.originalAmount),
//       rsAmountDec(disc.totals.discountAmount),
//       rsAmountDec(disc.totals.chargedAmount),
//     ]);
//     ensureSpace(90);
//     y = sectionHeading("Discount Breakdown", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Discount", "center"),
//           H("Given by"),
//           H("Count", "center"),
//           H("Original", "right"),
//           H("Discount", "right"),
//           H("Charged", "right"),
//         ],
//       ],
//       body: dRows,
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         0: { halign: "center" },
//         2: { halign: "center" },
//         3: { halign: "right" },
//         4: { halign: "right" },
//         5: { halign: "right" },
//       },
//       didParseCell: styleSpanRows,
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Card Issuance ────────────────────────────────────────── */
//   sectionHeadingWithRows("Card Issuance", [3, 2]);
//   drawStatRow(y, [
//     {
//       label: "New Cards Issued",
//       value: data.cardIssuance.newCardsIssued,
//       color: brand,
//     },
//     { label: "Cards Reset", value: data.cardIssuance.cardsReset, color: INK },
//     {
//       label: "New Customers",
//       value: data.cardIssuance.newCustomerCount,
//       sub: `${rsAmount(data.cardIssuance.newCustomerRevenue)} from them`,
//       color: SUCCESS,
//     },
//   ]);
//   drawStatRow(y, [
//     {
//       label: "Returning Revenue",
//       value: rsAmount(data.cardIssuance.returningCustomerRevenue),
//       color: INK,
//     },
//     {
//       label: "VIP Revenue",
//       value: rsAmount(data.cardIssuance.vipRevenue),
//       color: WARNING,
//     },
//   ]);

//   if (data.cardIssuance.cardStock) {
//     ensureSpace(28);
//     const cs = data.cardIssuance.cardStock;
//     const stockColor = cs.outOfStock ? DANGER : cs.lowStock ? WARNING : MUTED;
//     doc.setFillColor(...lightTint(stockColor, 0.12));
//     doc.roundedRect(margin, y - 14, contentWidth, 24, 5, 5, "F");
//     doc.setFontSize(9);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...stockColor);
//     doc.text(
//       `Card stock (${cs.itemName}): ${cs.remaining} left${cs.outOfStock ? " — OUT OF STOCK" : cs.lowStock ? " — running low" : ""}`,
//       margin + 10,
//       y + 2,
//     );
//     doc.setFont(undefined as any, "normal");
//     y += 26;
//   }

//   /* ── NEW - Card Replacements (only on days a card was replaced) ── */
//   const reps: any[] = data.cardIssuance.cardReplacements ?? [];
//   if (reps.length > 0) {
//     const fmtWhen = (iso: string) =>
//       new Date(iso).toLocaleString("en-IN", {
//         day: "2-digit",
//         month: "short",
//         hour: "2-digit",
//         minute: "2-digit",
//         timeZone: "Asia/Kolkata",
//       });
//     ensureSpace(80);
//     y = sectionHeading(`Card Replacements (${reps.length})`, y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Time"),
//           H("Card"),
//           H("Customer"),
//           H("Processed by"),
//           H("Mode"),
//           H("Fee", "right"),
//         ],
//       ],
//       body: reps.map((r: any) => [
//         fmtWhen(r.at),
//         r.cardRef,
//         r.customerPhoneMasked
//           ? `${r.customerName}\n${r.customerPhoneMasked}`
//           : r.customerName,
//         r.processedBy,
//         r.mode,
//         r.reversed ? `${rsAmount(r.fee)} (reversed)` : rsAmount(r.fee),
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: { 5: { halign: "right" } },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Game Card usage — conditional whole section ─────────── */
//   const gc = data.gameCardByType;
//   const gcTotal =
//     (gc?.master || 0) +
//     (gc?.technician || 0) +
//     (gc?.soft_play_exit || 0) +
//     (gc?.party || 0);
//   if (gcTotal > 0) {
//     sectionHeadingWithRows("Game Card Usage", [3, 1]);
//     drawStatRow(y, [
//       { label: "Master", value: gc.master || 0, color: [217, 119, 6] as any },
//       {
//         label: "Technician",
//         value: gc.technician || 0,
//         color: [37, 99, 235] as any,
//       },
//       {
//         label: "Soft Play Exit",
//         value: gc.soft_play_exit || 0,
//         color: [8, 145, 178] as any,
//       },
//     ]);
//     drawStatRow(y, [
//       { label: "Party", value: gc.party || 0, color: [192, 38, 211] as any },
//     ]);
//   }

//   /* ── Top Machines — bar chart ────────────────────────────── */
//   if (data.topGames?.length) {
//     const chartHeight = data.topGames.length * (9 + 7) + 40;
//     ensureSpace(23 + chartHeight);
//     y = sectionHeading("Top Machines", y);
//     y = drawBarChart(doc, {
//       x: margin,
//       y,
//       width: contentWidth,
//       rows: data.topGames,
//       valueKey: "amount",
//       labelKey: "deviceName",
//       color: brand,
//     });
//     y += 20;
//   }

//   /* ── Full Game Report ────────────────────────────────────── */
//   if (data.gameReport?.length) {
//     ensureSpace(80);
//     y = sectionHeading("Game Report — Every Machine", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Machine", "Play Count", "Avg / Play", "Amount"]],
//       body: data.gameReport.map((g: any) => [
//         g.deviceName,
//         String(g.playCount),
//         rsAmount(g.avgPerPlay),
//         g.playCount > 0 && g.amount === 0
//           ? `${rsAmount(g.amount)}  !`
//           : rsAmount(g.amount),
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "right" },
//         2: { halign: "right" },
//         3: { halign: "right" },
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Cashier-wise: collection chart + activity table + payment
//      mode table ───────────────────────────────────────────────── */
//   // `total` / `count` are the old (gross) fields; every new field is
//   // read with a fallback so a summary built by an older backend still
//   // renders instead of printing "undefined".
//   const staff: any[] = data.staffBreakdown ?? [];
//   if (staff.length > 0) {
//     const netOf = (c: any) => Number(c.netTotal ?? c.total ?? 0);
//     const chartRows = Math.min(staff.length, 6);
//     const chartHeight = chartRows * (9 + 7) + 40;
//     ensureSpace(23 + chartHeight + 40);
//     y = sectionHeading("Cashier-wise Collection", y);
//     y = drawBarChart(doc, {
//       x: margin,
//       y,
//       width: contentWidth,
//       rows: staff
//         .slice(0, 6)
//         .map((c) => ({ cashierName: c.cashierName, netValue: netOf(c) })),
//       valueKey: "netValue",
//       labelKey: "cashierName",
//       color: SUCCESS,
//     });
//     y += 12;

//     // Activity table: who sold what kind of thing, and what got reversed
//     const tot = staff.reduce(
//       (a, c) => ({
//         newCards: a.newCards + (c.newCards ?? 0),
//         recharges: a.recharges + (c.recharges ?? 0),
//         reissues: a.reissues + (c.reissues ?? 0),
//         reversedAmount: a.reversedAmount + (c.reversedAmount ?? 0),
//         reversedCount: a.reversedCount + (c.reversedCount ?? 0),
//         net: a.net + netOf(c),
//       }),
//       {
//         newCards: 0,
//         recharges: 0,
//         reissues: 0,
//         reversedAmount: 0,
//         reversedCount: 0,
//         net: 0,
//       },
//     );
//     const revText = (amt: number, cnt: number) =>
//       amt > 0 ? `${rsAmount(amt)} (${cnt})` : "—";
//     const actRows: any[] = staff.map((c) => [
//       c.cashierName,
//       String(c.newCards ?? 0),
//       String(c.recharges ?? 0),
//       String(c.reissues ?? 0),
//       revText(c.reversedAmount ?? 0, c.reversedCount ?? 0),
//       rsAmount(netOf(c)),
//     ]);
//     actRows.push([
//       "Total",
//       String(tot.newCards),
//       String(tot.recharges),
//       String(tot.reissues),
//       revText(tot.reversedAmount, tot.reversedCount),
//       rsAmount(tot.net),
//     ]);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Cashier"),
//           H("New Cards", "center"),
//           H("Recharges", "center"),
//           H("Reissues", "center"),
//           H("Reversed", "right"),
//           H("Net Total", "right"),
//         ],
//       ],
//       body: actRows,
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "center" },
//         2: { halign: "center" },
//         3: { halign: "center" },
//         4: { halign: "right" },
//         5: { halign: "right" },
//       },
//       didParseCell: styleLastRow(actRows.length),
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 16;

//     // Payment-mode table: how each cashier's money actually came in
//     const modeOf = (c: any, m: string) => Number(c.byMode?.[m]?.amount ?? 0);
//     const mRows: any[] = staff.map((c) => {
//       const cash = modeOf(c, "CASH");
//       const upi = modeOf(c, "UPI");
//       const card = modeOf(c, "CARD");
//       // Whatever isn't cash/UPI/card (split payments etc.) - computed
//       // as the remainder so every row always adds up to its Net Total.
//       const other = netOf(c) - cash - upi - card;
//       return [
//         c.cashierName,
//         rsAmount(cash),
//         rsAmount(upi),
//         rsAmount(card),
//         rsAmount(other),
//         rsAmount(netOf(c)),
//       ];
//     });
//     const sumCol = (m: string) => staff.reduce((s, c) => s + modeOf(c, m), 0);
//     const tCash = sumCol("CASH");
//     const tUpi = sumCol("UPI");
//     const tCard = sumCol("CARD");
//     mRows.push([
//       "Total",
//       rsAmount(tCash),
//       rsAmount(tUpi),
//       rsAmount(tCard),
//       rsAmount(tot.net - tCash - tUpi - tCard),
//       rsAmount(tot.net),
//     ]);
//     ensureSpace(40 + mRows.length * 22);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Cashier"),
//           H("Cash", "right"),
//           H("UPI", "right"),
//           H("Card", "right"),
//           H("Other", "right"),
//           H("Net Total", "right"),
//         ],
//       ],
//       body: mRows,
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "right" },
//         2: { halign: "right" },
//         3: { halign: "right" },
//         4: { halign: "right" },
//         5: { halign: "right" },
//       },
//       didParseCell: styleLastRow(mRows.length),
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Tickets & Inventory ──────────────────────────────────── */
//   sectionHeadingWithRows("Tickets & Inventory", [2]);
//   drawStatRow(y, [
//     {
//       label: "Tickets Won",
//       value: data.inventory.ticketsWon.total,
//       sub: `${data.inventory.ticketsWon.count} credits`,
//       color: WARNING,
//     },
//     {
//       label: "Tickets Redeemed",
//       value: data.inventory.ticketsRedeemed.total,
//       sub: `${data.inventory.ticketsRedeemed.count} redemptions`,
//       color: SUCCESS,
//     },
//   ]);

//   if (data.inventory.movements?.length) {
//     ensureSpace(80);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Item", "Change", "Reason"]],
//       body: data.inventory.movements.map((m: any) => [
//         m.itemName,
//         m.changeQty > 0 ? `+${m.changeQty}` : String(m.changeQty),
//         m.reason || "—",
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       willDrawPage: decoratePage,
//     });
//   }

//   /* ── Footer ───────────────────────────────────────────────── */
//   const pageCount = (doc.internal as any).getNumberOfPages();
//   for (let p = 1; p <= pageCount; p++) {
//     doc.setPage(p);
//     doc.setDrawColor(...LINE);
//     doc.setLineWidth(0.6);
//     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
//     doc.setFontSize(7.8);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "All Branches"}`,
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

// function drawBarChart(
//   doc: jsPDF,
//   {
//     x,
//     y,
//     width,
//     rows,
//     valueKey,
//     labelKey,
//     color,
//   }: {
//     x: number;
//     y: number;
//     width: number;
//     rows: any[];
//     valueKey: string;
//     labelKey: string;
//     color: [number, number, number];
//   },
// ) {
//   const barHeight = 9;
//   const gap = 7;
//   const labelWidth = 100;
//   const chartWidth = width - labelWidth - 70;
//   const max = Math.max(...rows.map((r) => r[valueKey]), 1);

//   rows.forEach((row, i) => {
//     const rowY = y + i * (barHeight + gap);
//     doc.setFontSize(8.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...INK);
//     doc.text(
//       truncate(doc, row[labelKey], labelWidth - 6),
//       x,
//       rowY + barHeight - 1.5,
//     );

//     doc.setFillColor(...HAIRLINE);
//     doc.roundedRect(x + labelWidth, rowY, chartWidth, barHeight, 3, 3, "F");
//     const barW = Math.max(2, (row[valueKey] / max) * chartWidth);
//     doc.setFillColor(...color);
//     doc.roundedRect(x + labelWidth, rowY, barW, barHeight, 3, 3, "F");

//     doc.setFontSize(8.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       rsAmount(row[valueKey]),
//       x + labelWidth + chartWidth + 6,
//       rowY + barHeight - 1.5,
//     );
//     doc.setFont(undefined as any, "normal");
//   });

//   return y + rows.length * (barHeight + gap);
// }

// // import jsPDF from "jspdf";
// // import autoTable from "jspdf-autotable";

// // function plainAmount(v: number): string {
// //   return Number(v ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// // }
// // function rsAmount(v: number): string {
// //   return `Rs. ${plainAmount(v)}`;
// // }

// // const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// // const INK: [number, number, number] = [20, 23, 31];
// // const MUTED: [number, number, number] = [78, 84, 98];
// // const LINE: [number, number, number] = [214, 214, 226];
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
// //     if (!res.ok) {
// //       console.warn(
// //         `[EOD PDF] Logo fetch failed: HTTP ${res.status} for ${url}`,
// //       );
// //       return null;
// //     }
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
// //     console.warn(
// //       `[EOD PDF] Logo could not be loaded (likely a CORS/network issue on the logo's host). URL: ${url}`,
// //       err,
// //     );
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

// // export interface EODPdfInput {
// //   tenantName: string;
// //   tenantLogoUrl?: string | null;
// //   tenantColor?: string | null;
// //   dateRangeLabel: string;
// //   branchLabel: string;
// //   data: any; // the exact shape eod.service.ts's getEODSummary returns
// // }

// // export async function buildEODPdfBuffer(input: EODPdfInput): Promise<Buffer> {
// //   const {
// //     tenantName,
// //     tenantLogoUrl,
// //     tenantColor,
// //     dateRangeLabel,
// //     branchLabel,
// //     data,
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

// //   const CARD_H = 64;
// //   const ROW_GAP = 10;
// //   const MAX_PER_ROW = 3;

// //   const drawStatCard = (
// //     x: number,
// //     cardY: number,
// //     w: number,
// //     item: {
// //       label: string;
// //       value: string | number;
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
// //     doc.text(truncate(doc, String(value), textW), textX, cardY + 39);

// //     if (sub) {
// //       doc.setFontSize(7.6);
// //       doc.setFont(undefined as any, "bold");
// //       doc.setTextColor(...MUTED);
// //       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
// //     }
// //   };

// //   const statRowsHeight = (itemCount: number) => {
// //     const rows = Math.ceil(itemCount / MAX_PER_ROW);
// //     return rows * (CARD_H + ROW_GAP);
// //   };

// //   const drawStatRow = (startY: number, items: any[]) => {
// //     let localY = startY;
// //     const gap = 8;
// //     for (let i = 0; i < items.length; i += MAX_PER_ROW) {
// //       const rowItems = items.slice(i, i + MAX_PER_ROW);
// //       if (localY + CARD_H > pageHeight - PAGE_BOTTOM_SAFE) {
// //         newPage();
// //         localY = y;
// //       }
// //       const w = (contentWidth - gap * (rowItems.length - 1)) / rowItems.length;
// //       rowItems.forEach((it, idx) =>
// //         drawStatCard(margin + idx * (w + gap), localY, w, it),
// //       );
// //       localY += CARD_H + ROW_GAP;
// //     }
// //     y = localY + 10;
// //     return y;
// //   };

// //   const sectionHeadingWithRows = (text: string, itemCounts: number[]) => {
// //     const rowsHeight = itemCounts.reduce(
// //       (sum, count) => sum + statRowsHeight(count),
// //       0,
// //     );
// //     ensureSpace(23 + rowsHeight);
// //     y = sectionHeading(text, y);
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
// //     } catch (err) {
// //       console.warn("[EOD PDF] jsPDF rejected the logo image data", err);
// //     }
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
// //   doc.text("Daily Sale / End of Day Report", titleX, y + 5);

// //   const branchText = branchLabel || "All Branches";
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
// //   doc.text(dateRangeLabel, contentRight, 58, { align: "right" });

// //   y = 88;
// //   doc.setDrawColor(...HAIRLINE);
// //   doc.setLineWidth(0.6);
// //   doc.line(margin, y, contentRight, y);
// //   y += 26;

// //   /* ── Hero: NET Collection primary, Gross secondary ────────── */
// //   const heroH = 78;
// //   const netW = contentWidth * 0.6;
// //   const grossW = contentWidth - netW - 12;

// //   const hasReversal = data.financial.moneySaleReversedTotal > 0;
// //   doc.setFillColor(
// //     ...(hasReversal ? lightTint(WARNING, 0.1) : lightTint(SUCCESS, 0.08)),
// //   );
// //   doc.roundedRect(margin, y, netW, heroH, 8, 8, "F");
// //   doc.setFillColor(...(hasReversal ? WARNING : SUCCESS));
// //   doc.roundedRect(margin, y, 5, heroH, 2.5, 2.5, "F");

// //   doc.setFontSize(9);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...MUTED);
// //   doc.text("NET COLLECTION", margin + inset + 4, y + 22);
// //   doc.setFontSize(26);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...(hasReversal ? WARNING : SUCCESS));
// //   doc.text(
// //     rsAmount(data.financial.netTotalCollection),
// //     margin + inset + 4,
// //     y + 50,
// //   );
// //   doc.setFontSize(8.4);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...(hasReversal ? WARNING : MUTED));
// //   doc.text(
// //     hasReversal
// //       ? truncate(
// //           doc,
// //           `After ${rsAmount(data.financial.moneySaleReversedTotal)} reversed (${data.financial.moneySaleReversedCount} txns)`,
// //           netW - inset * 2 - 4,
// //         )
// //       : "No sale reversals today — this is your final figure",
// //     margin + inset + 4,
// //     y + 66,
// //   );
// //   doc.setFont(undefined as any, "normal");

// //   const grossX = margin + netW + 12;
// //   doc.setFillColor(...CARD_BG);
// //   doc.roundedRect(grossX, y, grossW, heroH, 8, 8, "F");
// //   doc.setFontSize(8);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...MUTED);
// //   doc.text("GROSS (before deductions)", grossX + inset, y + 20);
// //   doc.setFontSize(17);
// //   doc.setFont(undefined as any, "bold");
// //   doc.setTextColor(...brand);
// //   doc.text(rsAmount(data.financial.totalCollection), grossX + inset, y + 42);
// //   doc.setFont(undefined as any, "normal");

// //   if (data.comparison?.changePct != null) {
// //     doc.setFontSize(7.6);
// //     doc.setFont(undefined as any, "bold");
// //     const up = data.comparison.changePct >= 0;
// //     doc.setTextColor(...(up ? SUCCESS : DANGER));
// //     doc.text(
// //       `${up ? "▲" : "▼"} ${Math.abs(data.comparison.changePct)}% vs previous`,
// //       grossX + inset,
// //       y + 60,
// //     );
// //     doc.setFont(undefined as any, "normal");
// //   }

// //   y += heroH + 22;

// //   /* ── Collection by Source ────────────────────────────────── */
// //   sectionHeadingWithRows("Collection by Source", [2]);
// //   const src = data.financial.bySource;
// //   drawStatRow(y, [
// //     {
// //       label: "In-Store (Cashier)",
// //       value: rsAmount(src.store.amount),
// //       sub: `${src.store.count} transactions`,
// //       color: INK,
// //     },
// //     {
// //       label: "App",
// //       value: rsAmount(src.online.amount),
// //       sub: `${src.online.count} transactions`,
// //       color: brand,
// //     },
// //   ]);

// //   /* ── Collection by Payment Mode ─────────────────────────── */
// //   ensureSpace(140);
// //   y = sectionHeading("Collection by Payment Mode", y);
// //   const modeBody = (
// //     obj: Record<string, { grossCount: number; netAmount: number }>,
// //   ) =>
// //     Object.entries(obj).map(([mode, v]) => [
// //       mode,
// //       String(v.grossCount),
// //       rsAmount(v.netAmount),
// //     ]);
// //   const cardModeRows = modeBody(data.financial.cardCollection.byMode);
// //   const directModeRows = modeBody(data.financial.directSale.byMode);

// //   const tableStartY = y;
// //   autoTable(doc, {
// //     startY: tableStartY,
// //     margin: { left: margin, right: pageWidth / 2 + 6 },
// //     tableWidth: pageWidth / 2 - margin - 6,
// //     head: [["Card Collection", "Count", "Amount"]],
// //     body: cardModeRows.length
// //       ? [
// //           ...cardModeRows,
// //           ["Total", "", rsAmount(data.financial.cardCollection.total)],
// //         ]
// //       : [["No card collection today", "", "Rs. 0"]],
// //     theme: "plain",
// //     styles: {
// //       cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
// //       fontSize: 8.6,
// //       textColor: INK,
// //       fontStyle: "bold",
// //     },
// //     headStyles: TABLE_HEAD(brand),
// //     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
// //     didParseCell: (d) => {
// //       if (d.row.index === cardModeRows.length && cardModeRows.length)
// //         d.cell.styles.fontStyle = "bold";
// //     },
// //     willDrawPage: decoratePage,
// //   });
// //   const leftFinalY = (doc as any).lastAutoTable.finalY;

// //   autoTable(doc, {
// //     startY: tableStartY,
// //     margin: { left: pageWidth / 2 + 6, right: margin },
// //     tableWidth: pageWidth / 2 - margin - 6,
// //     head: [["Direct Sale", "Count", "Amount"]],
// //     body: directModeRows.length
// //       ? [
// //           ...directModeRows,
// //           ["Total", "", rsAmount(data.financial.directSale.total)],
// //         ]
// //       : [["No direct sale today", "", "Rs. 0"]],
// //     theme: "plain",
// //     styles: {
// //       cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
// //       fontSize: 8.6,
// //       textColor: INK,
// //       fontStyle: "bold",
// //     },
// //     headStyles: TABLE_HEAD(brand),
// //     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
// //     willDrawPage: decoratePage,
// //   });
// //   const rightFinalY = (doc as any).lastAutoTable.finalY;

// //   y = Math.max(leftFinalY, rightFinalY) + 20;

// //   /* ── NEW - Direct Sale Breakdown (Inventory / Redemption /
// //      Card Reissue), item-wise ───────────────────────────────── */
// //   // The EOD report page and email already show this breakdown - the
// //   // PDF previously stopped at just the mode-level "Direct Sale"
// //   // total above, with no way to see WHICH products were actually
// //   // sold. This pulls directSale.lineItems (built in eod.service.ts)
// //   // straight into a table, grouped by category.
// //   const lineItems: any[] = data.financial.directSale?.lineItems ?? [];
// //   if (lineItems.length > 0) {
// //     const categoryLabel: Record<string, string> = {
// //       inventory: "Inventory",
// //       redemption: "Redemption",
// //       reissue: "Card Reissue (Lost Card)",
// //     };
// //     const categoryOrder = ["inventory", "redemption", "reissue"];
// //     const rows: any[] = [];
// //     for (const cat of categoryOrder) {
// //       const items = lineItems.filter((l) => l.category === cat);
// //       if (items.length === 0) continue;
// //       const subtotal = items.reduce((s, i) => s + i.amount, 0);
// //       for (const it of items) {
// //         rows.push([
// //           it.itemName,
// //           categoryLabel[cat],
// //           it.mode,
// //           `x ${it.qty}`,
// //           rsAmount(it.amount),
// //         ]);
// //       }
// //       rows.push([
// //         { content: `Subtotal — ${categoryLabel[cat]}`, colSpan: 4 },
// //         rsAmount(subtotal),
// //       ]);
// //     }

// //     ensureSpace(80);
// //     y = sectionHeading("Direct Sale Breakdown", y);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Item", "Category", "Mode", "Qty", "Amount"]],
// //       body: rows,
// //       theme: "striped",
// //       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
// //       headStyles: TABLE_HEAD(brand),
// //       columnStyles: {
// //         3: { halign: "right" },
// //         4: { halign: "right" },
// //       },
// //       didParseCell: (d) => {
// //         // FIXED - genuinely a TypeScript indexing issue, not a logic
// //         // bug: autoTable's RowInput type doesn't allow direct numeric
// //         // indexing without a cast. Casting to any[] first, same
// //         // runtime behavior.
// //         const rawRow = d.row.raw as any[];
// //         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
// //           d.cell.styles.fontStyle = "bold";
// //           d.cell.styles.fillColor = CARD_BG;
// //         }
// //       },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 20;
// //   }

// //   /* ── Quick Payment + Package Breakdown ──────────────────── */
// //   ensureSpace(110);
// //   y = sectionHeading("Quick Payment & Package Sales", y);
// //   const qpStartY = y;
// //   autoTable(doc, {
// //     startY: qpStartY,
// //     margin: { left: margin, right: pageWidth / 2 + 6 },
// //     tableWidth: pageWidth / 2 - margin - 6,
// //     head: [["Amount", "Count", "Total"]],
// //     body: data.financial.quickPayment?.length
// //       ? data.financial.quickPayment.map((r: any) => [
// //           rsAmount(r.amount),
// //           `x ${r.count}`,
// //           rsAmount(r.total),
// //         ])
// //       : [["No recharges today", "", "Rs. 0"]],
// //     theme: "striped",
// //     styles: { fontSize: 8.3, textColor: INK },
// //     headStyles: TABLE_HEAD(brand),
// //     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
// //     willDrawPage: decoratePage,
// //   });
// //   const qpLeftFinalY = (doc as any).lastAutoTable.finalY;

// //   autoTable(doc, {
// //     startY: qpStartY,
// //     margin: { left: pageWidth / 2 + 6, right: margin },
// //     tableWidth: pageWidth / 2 - margin - 6,
// //     head: [["Package", "Sold", "Amount"]],
// //     body: data.financial.packageBreakdown?.length
// //       ? data.financial.packageBreakdown.map((p: any) => [
// //           p.packageName,
// //           `x ${p.count}`,
// //           rsAmount(p.total),
// //         ])
// //       : [["No packages sold today", "", "Rs. 0"]],
// //     theme: "striped",
// //     styles: { fontSize: 8.3, textColor: INK },
// //     headStyles: TABLE_HEAD(brand),
// //     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
// //     willDrawPage: decoratePage,
// //   });
// //   const qpRightFinalY = (doc as any).lastAutoTable.finalY;

// //   y = Math.max(qpLeftFinalY, qpRightFinalY) + 20;

// //   /* ── Adjustments & Fees ──────────────────────────────────── */
// //   // FIXED - "Reversals" used to combine money AND game reversals
// //   // into one number, making it impossible to tell "how much actual
// //   // money did we give back" from "how many free replays did we
// //   // grant". Now genuinely two separate cards, matching the EOD
// //   // report page and email. 6 items total now ([3, 3] instead of
// //   // [3, 2]) - sectionHeadingWithRows reserves space for both rows
// //   // correctly either way.
// //   sectionHeadingWithRows("Adjustments & Fees", [3, 3]);
// //   drawStatRow(y, [
// //     {
// //       label: "Money Reversals",
// //       value: rsAmount(data.financial.moneySaleReversedTotal),
// //       sub: `${data.financial.moneySaleReversedCount} transactions`,
// //       color: DANGER,
// //     },
// //     {
// //       label: "Game Reversals",
// //       value: rsAmount(data.financial.gameReversalTotal),
// //       sub: `${data.financial.gameReversalCount} sessions`,
// //       color: [234, 88, 12] as any,
// //     },
// //     {
// //       label: "Refunds",
// //       value: rsAmount(data.financial.refundTotal),
// //       color: WARNING,
// //     },
// //   ]);
// //   drawStatRow(y, [
// //     {
// //       label: "Reissue Fees",
// //       value: rsAmount(data.financial.reissueFeeTotal),
// //       color: INK,
// //     },
// //     {
// //       label: "Discounts Given",
// //       value: rsAmount(data.financial.discounts.total),
// //       sub: `${data.financial.discounts.count} used`,
// //       color: SUCCESS,
// //     },
// //     {
// //       label: "Split Payments",
// //       value: rsAmount(data.financial.splitTender.total),
// //       sub: `${data.financial.splitTender.count} transactions`,
// //       color: INK,
// //     },
// //   ]);

// //   /* ── Card Issuance ────────────────────────────────────────── */
// //   sectionHeadingWithRows("Card Issuance", [3, 2]);
// //   drawStatRow(y, [
// //     {
// //       label: "New Cards Issued",
// //       value: data.cardIssuance.newCardsIssued,
// //       color: brand,
// //     },
// //     { label: "Cards Reset", value: data.cardIssuance.cardsReset, color: INK },
// //     {
// //       label: "New Customers",
// //       value: data.cardIssuance.newCustomerCount,
// //       sub: `${rsAmount(data.cardIssuance.newCustomerRevenue)} from them`,
// //       color: SUCCESS,
// //     },
// //   ]);
// //   drawStatRow(y, [
// //     {
// //       label: "Returning Revenue",
// //       value: rsAmount(data.cardIssuance.returningCustomerRevenue),
// //       color: INK,
// //     },
// //     {
// //       label: "VIP Revenue",
// //       value: rsAmount(data.cardIssuance.vipRevenue),
// //       color: WARNING,
// //     },
// //   ]);

// //   if (data.cardIssuance.cardStock) {
// //     ensureSpace(28);
// //     const cs = data.cardIssuance.cardStock;
// //     const stockColor = cs.outOfStock ? DANGER : cs.lowStock ? WARNING : MUTED;
// //     doc.setFillColor(...lightTint(stockColor, 0.12));
// //     doc.roundedRect(margin, y - 14, contentWidth, 24, 5, 5, "F");
// //     doc.setFontSize(9);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...stockColor);
// //     doc.text(
// //       `Card stock (${cs.itemName}): ${cs.remaining} left${cs.outOfStock ? " — OUT OF STOCK" : cs.lowStock ? " — running low" : ""}`,
// //       margin + 10,
// //       y + 2,
// //     );
// //     doc.setFont(undefined as any, "normal");
// //     y += 26;
// //   }

// //   /* ── Game Card usage — conditional whole section ─────────── */
// //   const gc = data.gameCardByType;
// //   const gcTotal =
// //     (gc?.master || 0) +
// //     (gc?.technician || 0) +
// //     (gc?.soft_play_exit || 0) +
// //     (gc?.party || 0);
// //   if (gcTotal > 0) {
// //     sectionHeadingWithRows("Game Card Usage", [3, 1]);
// //     drawStatRow(y, [
// //       { label: "Master", value: gc.master || 0, color: [217, 119, 6] as any },
// //       {
// //         label: "Technician",
// //         value: gc.technician || 0,
// //         color: [37, 99, 235] as any,
// //       },
// //       {
// //         label: "Soft Play Exit",
// //         value: gc.soft_play_exit || 0,
// //         color: [8, 145, 178] as any,
// //       },
// //     ]);
// //     drawStatRow(y, [
// //       { label: "Party", value: gc.party || 0, color: [192, 38, 211] as any },
// //     ]);
// //   }

// //   /* ── Top Machines — bar chart ────────────────────────────── */
// //   if (data.topGames?.length) {
// //     const chartHeight = data.topGames.length * (9 + 7) + 40;
// //     ensureSpace(23 + chartHeight);
// //     y = sectionHeading("Top Machines", y);
// //     y = drawBarChart(doc, {
// //       x: margin,
// //       y,
// //       width: contentWidth,
// //       rows: data.topGames,
// //       valueKey: "amount",
// //       labelKey: "deviceName",
// //       color: brand,
// //     });
// //     y += 20;
// //   }

// //   /* ── Full Game Report ────────────────────────────────────── */
// //   if (data.gameReport?.length) {
// //     ensureSpace(80);
// //     y = sectionHeading("Game Report — Every Machine", y);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Machine", "Play Count", "Avg / Play", "Amount"]],
// //       body: data.gameReport.map((g: any) => [
// //         g.deviceName,
// //         String(g.playCount),
// //         rsAmount(g.avgPerPlay),
// //         g.playCount > 0 && g.amount === 0
// //           ? `${rsAmount(g.amount)}  !`
// //           : rsAmount(g.amount),
// //       ]),
// //       theme: "striped",
// //       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
// //       headStyles: TABLE_HEAD(brand),
// //       columnStyles: {
// //         1: { halign: "right" },
// //         2: { halign: "right" },
// //         3: { halign: "right" },
// //       },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 20;
// //   }

// //   /* ── Cashier collection ──────────────────────────────────── */
// //   if (data.staffBreakdown?.length) {
// //     const chartRows = Math.min(data.staffBreakdown.length, 6);
// //     const chartHeight = chartRows * (9 + 7) + 40;
// //     ensureSpace(23 + chartHeight + 40);
// //     y = sectionHeading("Cashier-wise Collection", y);
// //     y = drawBarChart(doc, {
// //       x: margin,
// //       y,
// //       width: contentWidth,
// //       rows: data.staffBreakdown.slice(0, 6),
// //       valueKey: "total",
// //       labelKey: "cashierName",
// //       color: SUCCESS,
// //     });
// //     y += 12;
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Cashier", "Transactions", "Total"]],
// //       body: data.staffBreakdown.map((c: any) => [
// //         c.cashierName,
// //         String(c.count),
// //         rsAmount(c.total),
// //       ]),
// //       theme: "striped",
// //       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
// //       headStyles: TABLE_HEAD(brand),
// //       columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
// //       willDrawPage: decoratePage,
// //     });
// //     y = (doc as any).lastAutoTable.finalY + 20;
// //   }

// //   /* ── Tickets & Inventory ──────────────────────────────────── */
// //   sectionHeadingWithRows("Tickets & Inventory", [2]);
// //   drawStatRow(y, [
// //     {
// //       label: "Tickets Won",
// //       value: data.inventory.ticketsWon.total,
// //       sub: `${data.inventory.ticketsWon.count} credits`,
// //       color: WARNING,
// //     },
// //     {
// //       label: "Tickets Redeemed",
// //       value: data.inventory.ticketsRedeemed.total,
// //       sub: `${data.inventory.ticketsRedeemed.count} redemptions`,
// //       color: SUCCESS,
// //     },
// //   ]);

// //   if (data.inventory.movements?.length) {
// //     ensureSpace(80);
// //     autoTable(doc, {
// //       startY: y,
// //       margin: { left: margin, right: margin },
// //       head: [["Item", "Change", "Reason"]],
// //       body: data.inventory.movements.map((m: any) => [
// //         m.itemName,
// //         m.changeQty > 0 ? `+${m.changeQty}` : String(m.changeQty),
// //         m.reason || "—",
// //       ]),
// //       theme: "striped",
// //       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
// //       headStyles: TABLE_HEAD(brand),
// //       willDrawPage: decoratePage,
// //     });
// //   }

// //   /* ── Footer ───────────────────────────────────────────────── */
// //   const pageCount = (doc.internal as any).getNumberOfPages();
// //   for (let p = 1; p <= pageCount; p++) {
// //     doc.setPage(p);
// //     doc.setDrawColor(...LINE);
// //     doc.setLineWidth(0.6);
// //     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
// //     doc.setFontSize(7.8);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text(
// //       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "All Branches"}`,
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

// // function drawBarChart(
// //   doc: jsPDF,
// //   {
// //     x,
// //     y,
// //     width,
// //     rows,
// //     valueKey,
// //     labelKey,
// //     color,
// //   }: {
// //     x: number;
// //     y: number;
// //     width: number;
// //     rows: any[];
// //     valueKey: string;
// //     labelKey: string;
// //     color: [number, number, number];
// //   },
// // ) {
// //   const barHeight = 9;
// //   const gap = 7;
// //   const labelWidth = 100;
// //   const chartWidth = width - labelWidth - 70;
// //   const max = Math.max(...rows.map((r) => r[valueKey]), 1);

// //   rows.forEach((row, i) => {
// //     const rowY = y + i * (barHeight + gap);
// //     doc.setFontSize(8.6);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...INK);
// //     doc.text(
// //       truncate(doc, row[labelKey], labelWidth - 6),
// //       x,
// //       rowY + barHeight - 1.5,
// //     );

// //     doc.setFillColor(...HAIRLINE);
// //     doc.roundedRect(x + labelWidth, rowY, chartWidth, barHeight, 3, 3, "F");
// //     const barW = Math.max(2, (row[valueKey] / max) * chartWidth);
// //     doc.setFillColor(...color);
// //     doc.roundedRect(x + labelWidth, rowY, barW, barHeight, 3, 3, "F");

// //     doc.setFontSize(8.6);
// //     doc.setFont(undefined as any, "bold");
// //     doc.setTextColor(...MUTED);
// //     doc.text(
// //       rsAmount(row[valueKey]),
// //       x + labelWidth + chartWidth + 6,
// //       rowY + barHeight - 1.5,
// //     );
// //     doc.setFont(undefined as any, "normal");
// //   });

// //   return y + rows.length * (barHeight + gap);
// // }

// import jsPDF from "jspdf";
// import autoTable from "jspdf-autotable";

// function plainAmount(v: number): string {
//   return Number(v ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// }
// function rsAmount(v: number): string {
//   return `Rs. ${plainAmount(v)}`;
// }
// // NEW - keeps up to 2 decimals. Used only where a table shows
// // original / discount / charged side by side: rounding each to whole
// // rupees there can make the three columns visibly fail to add up.
// function rsAmountDec(v: number): string {
//   return `Rs. ${Number(v ?? 0).toLocaleString("en-IN", {
//     minimumFractionDigits: Number.isInteger(Number(v ?? 0)) ? 0 : 2,
//     maximumFractionDigits: 2,
//   })}`;
// }

// const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// const INK: [number, number, number] = [20, 23, 31];
// const MUTED: [number, number, number] = [78, 84, 98];
// const LINE: [number, number, number] = [214, 214, 226];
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
//     if (!res.ok) {
//       console.warn(
//         `[EOD PDF] Logo fetch failed: HTTP ${res.status} for ${url}`,
//       );
//       return null;
//     }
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
//     console.warn(
//       `[EOD PDF] Logo could not be loaded (likely a CORS/network issue on the logo's host). URL: ${url}`,
//       err,
//     );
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

// // NEW - header cell with explicit alignment, so a right-aligned
// // number column gets a right-aligned header too (autoTable otherwise
// // leaves the header text left-aligned above right-aligned values).
// const H = (label: string, align: "left" | "center" | "right" = "left") => ({
//   content: label,
//   styles: { halign: align },
// });

// export interface EODPdfInput {
//   tenantName: string;
//   tenantLogoUrl?: string | null;
//   tenantColor?: string | null;
//   dateRangeLabel: string;
//   branchLabel: string;
//   data: any; // the exact shape eod.service.ts's getEODSummary returns
// }

// export async function buildEODPdfBuffer(input: EODPdfInput): Promise<Buffer> {
//   const {
//     tenantName,
//     tenantLogoUrl,
//     tenantColor,
//     dateRangeLabel,
//     branchLabel,
//     data,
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

//   // Any table row whose first cell spans columns (subtotal / total
//   // rows) gets bold text on the tinted card background - one shared
//   // rule so every table in this report styles its totals the same way.
//   const styleSpanRows = (d: any) => {
//     const rawRow = d.row.raw as any[];
//     if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
//       d.cell.styles.fontStyle = "bold";
//       d.cell.styles.fillColor = CARD_BG;
//     }
//   };
//   // Same idea for tables whose last row is a plain "Total" row.
//   const styleLastRow = (bodyLen: number) => (d: any) => {
//     if (d.section === "body" && d.row.index === bodyLen - 1) {
//       d.cell.styles.fontStyle = "bold";
//       d.cell.styles.fillColor = CARD_BG;
//     }
//   };

//   const CARD_H = 64;
//   const ROW_GAP = 10;
//   const MAX_PER_ROW = 3;

//   const drawStatCard = (
//     x: number,
//     cardY: number,
//     w: number,
//     item: {
//       label: string;
//       value: string | number;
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
//     doc.text(truncate(doc, String(value), textW), textX, cardY + 39);

//     if (sub) {
//       doc.setFontSize(7.6);
//       doc.setFont(undefined as any, "bold");
//       doc.setTextColor(...MUTED);
//       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
//     }
//   };

//   const statRowsHeight = (itemCount: number) => {
//     const rows = Math.ceil(itemCount / MAX_PER_ROW);
//     return rows * (CARD_H + ROW_GAP);
//   };

//   const drawStatRow = (startY: number, items: any[]) => {
//     let localY = startY;
//     const gap = 8;
//     for (let i = 0; i < items.length; i += MAX_PER_ROW) {
//       const rowItems = items.slice(i, i + MAX_PER_ROW);
//       if (localY + CARD_H > pageHeight - PAGE_BOTTOM_SAFE) {
//         newPage();
//         localY = y;
//       }
//       const w = (contentWidth - gap * (rowItems.length - 1)) / rowItems.length;
//       rowItems.forEach((it, idx) =>
//         drawStatCard(margin + idx * (w + gap), localY, w, it),
//       );
//       localY += CARD_H + ROW_GAP;
//     }
//     y = localY + 10;
//     return y;
//   };

//   const sectionHeadingWithRows = (text: string, itemCounts: number[]) => {
//     const rowsHeight = itemCounts.reduce(
//       (sum, count) => sum + statRowsHeight(count),
//       0,
//     );
//     ensureSpace(23 + rowsHeight);
//     y = sectionHeading(text, y);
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
//     } catch (err) {
//       console.warn("[EOD PDF] jsPDF rejected the logo image data", err);
//     }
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
//   doc.text("Daily Sale / End of Day Report", titleX, y + 5);

//   const branchText = branchLabel || "All Branches";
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
//   doc.text(dateRangeLabel, contentRight, 58, { align: "right" });

//   y = 88;
//   doc.setDrawColor(...HAIRLINE);
//   doc.setLineWidth(0.6);
//   doc.line(margin, y, contentRight, y);
//   y += 26;

//   /* ── Hero: NET Collection primary, Gross secondary ────────── */
//   const heroH = 78;
//   const netW = contentWidth * 0.6;
//   const grossW = contentWidth - netW - 12;

//   const hasReversal = data.financial.moneySaleReversedTotal > 0;
//   doc.setFillColor(
//     ...(hasReversal ? lightTint(WARNING, 0.1) : lightTint(SUCCESS, 0.08)),
//   );
//   doc.roundedRect(margin, y, netW, heroH, 8, 8, "F");
//   doc.setFillColor(...(hasReversal ? WARNING : SUCCESS));
//   doc.roundedRect(margin, y, 5, heroH, 2.5, 2.5, "F");

//   doc.setFontSize(9);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text("NET COLLECTION", margin + inset + 4, y + 22);
//   doc.setFontSize(26);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...(hasReversal ? WARNING : SUCCESS));
//   doc.text(
//     rsAmount(data.financial.netTotalCollection),
//     margin + inset + 4,
//     y + 50,
//   );
//   doc.setFontSize(8.4);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...(hasReversal ? WARNING : MUTED));
//   doc.text(
//     hasReversal
//       ? truncate(
//           doc,
//           `After ${rsAmount(data.financial.moneySaleReversedTotal)} reversed (${data.financial.moneySaleReversedCount} txns)`,
//           netW - inset * 2 - 4,
//         )
//       : "No sale reversals today — this is your final figure",
//     margin + inset + 4,
//     y + 66,
//   );
//   doc.setFont(undefined as any, "normal");

//   const grossX = margin + netW + 12;
//   doc.setFillColor(...CARD_BG);
//   doc.roundedRect(grossX, y, grossW, heroH, 8, 8, "F");
//   doc.setFontSize(8);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text("GROSS (before deductions)", grossX + inset, y + 20);
//   doc.setFontSize(17);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...brand);
//   doc.text(rsAmount(data.financial.totalCollection), grossX + inset, y + 42);
//   doc.setFont(undefined as any, "normal");

//   if (data.comparison?.changePct != null) {
//     doc.setFontSize(7.6);
//     doc.setFont(undefined as any, "bold");
//     const up = data.comparison.changePct >= 0;
//     doc.setTextColor(...(up ? SUCCESS : DANGER));
//     doc.text(
//       `${up ? "+" : "-"}${Math.abs(data.comparison.changePct)}% vs previous`,
//       grossX + inset,
//       y + 60,
//     );
//     doc.setFont(undefined as any, "normal");
//   }

//   y += heroH + 22;

//   /* ── Collection by Source ────────────────────────────────── */
//   sectionHeadingWithRows("Collection by Source", [2]);
//   const src = data.financial.bySource;
//   drawStatRow(y, [
//     {
//       label: "In-Store (Cashier)",
//       value: rsAmount(src.store.amount),
//       sub: `${src.store.count} transactions`,
//       color: INK,
//     },
//     {
//       label: "App",
//       value: rsAmount(src.online.amount),
//       sub: `${src.online.count} transactions`,
//       color: brand,
//     },
//   ]);

//   /* ── NEW - New Card Issue vs Recharge ─────────────────────── */
//   // The two always add up to the Card Collection total (they are the
//   // same money, just sliced by "was this the card's first recharge
//   // ever"). Skipped entirely if the backend didn't send the split.
//   const kindData = data.financial.cardCollection?.byKind;
//   if (kindData) {
//     sectionHeadingWithRows("New Card Issue vs Recharge", [3]);
//     drawStatRow(y, [
//       {
//         label: "New Card Issue",
//         value: rsAmount(kindData.newCard.netAmount),
//         sub: `${kindData.newCard.netCount} cards • ${kindData.newCard.sharePct}% of card sales`,
//         color: brand,
//       },
//       {
//         label: "Recharge (existing cards)",
//         value: rsAmount(kindData.recharge.netAmount),
//         sub: `${kindData.recharge.netCount} recharges • ${kindData.recharge.sharePct}% of card sales`,
//         color: SUCCESS,
//       },
//       {
//         label: "Total Card Collection (net)",
//         value: rsAmount(data.financial.cardCollection.total),
//         sub: `${kindData.newCard.netCount + kindData.recharge.netCount} transactions`,
//         color: INK,
//       },
//     ]);

//     const kbm = data.financial.cardCollection.byKindAndMode;
//     const kindModes = [
//       ...new Set([
//         ...Object.keys(kbm?.newCard ?? {}),
//         ...Object.keys(kbm?.recharge ?? {}),
//       ]),
//     ];
//     if (kindModes.length > 0) {
//       let totNew = 0;
//       let totRech = 0;
//       const kindRows = kindModes.map((m) => {
//         const n = kbm?.newCard?.[m]?.netAmount ?? 0;
//         const r = kbm?.recharge?.[m]?.netAmount ?? 0;
//         totNew += n;
//         totRech += r;
//         return [m, rsAmount(n), rsAmount(r), rsAmount(n + r)];
//       });
//       kindRows.push([
//         "Total",
//         rsAmount(totNew),
//         rsAmount(totRech),
//         rsAmount(totNew + totRech),
//       ]);
//       ensureSpace(40 + kindRows.length * 22);
//       autoTable(doc, {
//         startY: y,
//         margin: { left: margin, right: margin },
//         head: [
//           [
//             H("Payment Mode"),
//             H("New Card Issue", "right"),
//             H("Recharge", "right"),
//             H("Total", "right"),
//           ],
//         ],
//         body: kindRows,
//         theme: "striped",
//         styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//         headStyles: TABLE_HEAD(brand),
//         columnStyles: {
//           1: { halign: "right" },
//           2: { halign: "right" },
//           3: { halign: "right" },
//         },
//         didParseCell: styleLastRow(kindRows.length),
//         willDrawPage: decoratePage,
//       });
//       y = (doc as any).lastAutoTable.finalY + 20;
//     }
//   }

//   /* ── Collection by Payment Mode ─────────────────────────── */
//   ensureSpace(140);
//   y = sectionHeading("Collection by Payment Mode", y);
//   const modeBody = (
//     obj: Record<string, { grossCount: number; netAmount: number }>,
//   ) =>
//     Object.entries(obj).map(([mode, v]) => [
//       mode,
//       String(v.grossCount),
//       rsAmount(v.netAmount),
//     ]);
//   const cardModeRows = modeBody(data.financial.cardCollection.byMode);
//   const directModeRows = modeBody(data.financial.directSale.byMode);

//   const tableStartY = y;
//   autoTable(doc, {
//     startY: tableStartY,
//     margin: { left: margin, right: pageWidth / 2 + 6 },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Card Collection", "Count", "Amount"]],
//     body: cardModeRows.length
//       ? [
//           ...cardModeRows,
//           ["Total", "", rsAmount(data.financial.cardCollection.total)],
//         ]
//       : [["No card collection today", "", "Rs. 0"]],
//     theme: "plain",
//     styles: {
//       cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
//       fontSize: 8.6,
//       textColor: INK,
//       fontStyle: "bold",
//     },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     didParseCell: (d) => {
//       if (d.row.index === cardModeRows.length && cardModeRows.length)
//         d.cell.styles.fontStyle = "bold";
//     },
//     willDrawPage: decoratePage,
//   });
//   const leftFinalY = (doc as any).lastAutoTable.finalY;

//   autoTable(doc, {
//     startY: tableStartY,
//     margin: { left: pageWidth / 2 + 6, right: margin },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Direct Sale", "Count", "Amount"]],
//     body: directModeRows.length
//       ? [
//           ...directModeRows,
//           ["Total", "", rsAmount(data.financial.directSale.total)],
//         ]
//       : [["No direct sale today", "", "Rs. 0"]],
//     theme: "plain",
//     styles: {
//       cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
//       fontSize: 8.6,
//       textColor: INK,
//       fontStyle: "bold",
//     },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const rightFinalY = (doc as any).lastAutoTable.finalY;

//   y = Math.max(leftFinalY, rightFinalY) + 20;

//   /* ── Direct Sale Breakdown (Inventory / Redemption /
//      Card Reissue), item-wise ───────────────────────────────── */
//   const lineItems: any[] = data.financial.directSale?.lineItems ?? [];
//   if (lineItems.length > 0) {
//     const categoryLabel: Record<string, string> = {
//       inventory: "Inventory",
//       redemption: "Redemption",
//       reissue: "Card Reissue (Lost Card)",
//     };
//     const categoryOrder = ["inventory", "redemption", "reissue"];
//     const rows: any[] = [];
//     for (const cat of categoryOrder) {
//       const items = lineItems.filter((l) => l.category === cat);
//       if (items.length === 0) continue;
//       const subtotal = items.reduce((s, i) => s + i.amount, 0);
//       for (const it of items) {
//         rows.push([
//           it.itemName,
//           categoryLabel[cat],
//           it.mode,
//           `x ${it.qty}`,
//           rsAmount(it.amount),
//         ]);
//       }
//       rows.push([
//         { content: `Subtotal — ${categoryLabel[cat]}`, colSpan: 4 },
//         rsAmount(subtotal),
//       ]);
//     }

//     ensureSpace(80);
//     y = sectionHeading("Direct Sale Breakdown", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Item", "Category", "Mode", "Qty", "Amount"]],
//       body: rows,
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         3: { halign: "right" },
//         4: { halign: "right" },
//       },
//       didParseCell: styleSpanRows,
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Quick Payment + Package Breakdown ──────────────────── */
//   ensureSpace(110);
//   y = sectionHeading("Quick Payment & Package Sales", y);
//   const qpStartY = y;
//   autoTable(doc, {
//     startY: qpStartY,
//     margin: { left: margin, right: pageWidth / 2 + 6 },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Amount", "Count", "Total"]],
//     body: data.financial.quickPayment?.length
//       ? data.financial.quickPayment.map((r: any) => [
//           rsAmount(r.amount),
//           `x ${r.count}`,
//           rsAmount(r.total),
//         ])
//       : [["No recharges today", "", "Rs. 0"]],
//     theme: "striped",
//     styles: { fontSize: 8.3, textColor: INK },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const qpLeftFinalY = (doc as any).lastAutoTable.finalY;

//   autoTable(doc, {
//     startY: qpStartY,
//     margin: { left: pageWidth / 2 + 6, right: margin },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Package", "Sold", "Amount"]],
//     body: data.financial.packageBreakdown?.length
//       ? data.financial.packageBreakdown.map((p: any) => [
//           p.packageName,
//           `x ${p.count}`,
//           rsAmount(p.total),
//         ])
//       : [["No packages sold today", "", "Rs. 0"]],
//     theme: "striped",
//     styles: { fontSize: 8.3, textColor: INK },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const qpRightFinalY = (doc as any).lastAutoTable.finalY;

//   y = Math.max(qpLeftFinalY, qpRightFinalY) + 20;

//   /* ── NEW - Product Breakdown (what was sold, split New Card Issue
//      vs Recharge, with qty) ──────────────────────────────────── */
//   const pb = data.financial.productBreakdown;
//   const pLines: any[] = pb?.lines ?? [];
//   if (pLines.length > 0) {
//     const kinds = [
//       { key: "new_card", label: "New Card Issue", tot: pb.totals?.newCard },
//       { key: "recharge", label: "Recharge", tot: pb.totals?.recharge },
//     ];
//     const pRows: any[] = [];
//     for (const k of kinds) {
//       const items = pLines.filter((l) => l.kind === k.key);
//       if (items.length === 0) continue;
//       for (const it of items) {
//         // "12 (-1)" = 12 sold net, 1 more was sold and then reversed
//         const qtyText =
//           it.reversedQty > 0
//             ? `${it.netQty} (-${it.reversedQty})`
//             : String(it.netQty);
//         pRows.push([
//           it.name,
//           it.discountPct > 0 ? `${it.discountPct}%` : "—",
//           rsAmount(it.unitAmount),
//           qtyText,
//           rsAmount(it.netAmount),
//         ]);
//       }
//       pRows.push([
//         { content: `Total — ${k.label}`, colSpan: 3 },
//         String(k.tot?.qty ?? 0),
//         rsAmount(k.tot?.amount ?? 0),
//       ]);
//     }
//     ensureSpace(80);
//     y = sectionHeading("Product Breakdown", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Product"),
//           H("Discount", "center"),
//           H("Rate", "right"),
//           H("Qty", "right"),
//           H("Amount", "right"),
//         ],
//       ],
//       body: pRows,
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "center" },
//         2: { halign: "right" },
//         3: { halign: "right" },
//         4: { halign: "right" },
//       },
//       didParseCell: styleSpanRows,
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Adjustments & Fees ──────────────────────────────────── */
//   sectionHeadingWithRows("Adjustments & Fees", [3, 3]);
//   drawStatRow(y, [
//     {
//       label: "Money Reversals",
//       value: rsAmount(data.financial.moneySaleReversedTotal),
//       sub: `${data.financial.moneySaleReversedCount} transactions`,
//       color: DANGER,
//     },
//     {
//       label: "Game Reversals",
//       value: rsAmount(data.financial.gameReversalTotal),
//       sub: `${data.financial.gameReversalCount} sessions`,
//       color: [234, 88, 12] as any,
//     },
//     {
//       label: "Refunds",
//       value: rsAmount(data.financial.refundTotal),
//       color: WARNING,
//     },
//   ]);
//   drawStatRow(y, [
//     {
//       label: "Reissue Fees",
//       value: rsAmount(data.financial.reissueFeeTotal),
//       color: INK,
//     },
//     {
//       label: "Discounts Given",
//       value: rsAmount(data.financial.discounts.total),
//       sub: `${data.financial.discounts.count} used`,
//       color: SUCCESS,
//     },
//     {
//       label: "Split Payments",
//       value: rsAmount(data.financial.splitTender.total),
//       sub: `${data.financial.splitTender.count} transactions`,
//       color: INK,
//     },
//   ]);

//   /* ── NEW - Discount Breakdown (only on days a discount was
//      actually given) ─────────────────────────────────────────── */
//   const disc = data.financial.discountBreakdown;
//   if (disc?.hasDiscounts && disc.rows?.length) {
//     const dRows: any[] = disc.rows.map((r: any) => [
//       `${r.discountPct}%`,
//       r.cashierName,
//       String(r.count),
//       rsAmountDec(r.originalAmount),
//       rsAmountDec(r.discountAmount),
//       rsAmountDec(r.chargedAmount),
//     ]);
//     dRows.push([
//       { content: "Total", colSpan: 2, styles: { halign: "left" } },
//       String(disc.totals.count),
//       rsAmountDec(disc.totals.originalAmount),
//       rsAmountDec(disc.totals.discountAmount),
//       rsAmountDec(disc.totals.chargedAmount),
//     ]);
//     ensureSpace(90);
//     y = sectionHeading("Discount Breakdown", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Discount", "center"),
//           H("Given by"),
//           H("Count", "center"),
//           H("Original", "right"),
//           H("Discount", "right"),
//           H("Charged", "right"),
//         ],
//       ],
//       body: dRows,
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         0: { halign: "center" },
//         2: { halign: "center" },
//         3: { halign: "right" },
//         4: { halign: "right" },
//         5: { halign: "right" },
//       },
//       didParseCell: styleSpanRows,
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Card Issuance ────────────────────────────────────────── */
//   sectionHeadingWithRows("Card Issuance", [3, 2]);
//   drawStatRow(y, [
//     {
//       label: "New Cards Issued",
//       value: data.cardIssuance.newCardsIssued,
//       color: brand,
//     },
//     { label: "Cards Reset", value: data.cardIssuance.cardsReset, color: INK },
//     {
//       label: "New Customers",
//       value: data.cardIssuance.newCustomerCount,
//       sub: `${rsAmount(data.cardIssuance.newCustomerRevenue)} from them`,
//       color: SUCCESS,
//     },
//   ]);
//   drawStatRow(y, [
//     {
//       label: "Returning Revenue",
//       value: rsAmount(data.cardIssuance.returningCustomerRevenue),
//       color: INK,
//     },
//     {
//       label: "VIP Revenue",
//       value: rsAmount(data.cardIssuance.vipRevenue),
//       color: WARNING,
//     },
//   ]);

//   if (data.cardIssuance.cardStock) {
//     ensureSpace(28);
//     const cs = data.cardIssuance.cardStock;
//     const stockColor = cs.outOfStock ? DANGER : cs.lowStock ? WARNING : MUTED;
//     doc.setFillColor(...lightTint(stockColor, 0.12));
//     doc.roundedRect(margin, y - 14, contentWidth, 24, 5, 5, "F");
//     doc.setFontSize(9);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...stockColor);
//     doc.text(
//       `Card stock (${cs.itemName}): ${cs.remaining} left${cs.outOfStock ? " — OUT OF STOCK" : cs.lowStock ? " — running low" : ""}`,
//       margin + 10,
//       y + 2,
//     );
//     doc.setFont(undefined as any, "normal");
//     y += 26;
//   }

//   /* ── NEW - Card Replacements (only on days a card was replaced) ── */
//   const reps: any[] = data.cardIssuance.cardReplacements ?? [];
//   if (reps.length > 0) {
//     const fmtWhen = (iso: string) =>
//       new Date(iso).toLocaleString("en-IN", {
//         day: "2-digit",
//         month: "short",
//         hour: "2-digit",
//         minute: "2-digit",
//         timeZone: "Asia/Kolkata",
//       });
//     ensureSpace(80);
//     y = sectionHeading(`Card Replacements (${reps.length})`, y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Time"),
//           H("Card"),
//           H("Customer"),
//           H("Processed by"),
//           H("Mode"),
//           H("Fee", "right"),
//         ],
//       ],
//       body: reps.map((r: any) => [
//         fmtWhen(r.at),
//         r.cardRef,
//         r.customerPhoneMasked
//           ? `${r.customerName}\n${r.customerPhoneMasked}`
//           : r.customerName,
//         r.processedBy,
//         r.mode,
//         r.reversed ? `${rsAmount(r.fee)} (reversed)` : rsAmount(r.fee),
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: { 5: { halign: "right" } },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Game Card usage — conditional whole section ─────────── */
//   const gc = data.gameCardByType;
//   const gcTotal =
//     (gc?.master || 0) +
//     (gc?.technician || 0) +
//     (gc?.soft_play_exit || 0) +
//     (gc?.party || 0);
//   if (gcTotal > 0) {
//     sectionHeadingWithRows("Game Card Usage", [3, 1]);
//     drawStatRow(y, [
//       { label: "Master", value: gc.master || 0, color: [217, 119, 6] as any },
//       {
//         label: "Technician",
//         value: gc.technician || 0,
//         color: [37, 99, 235] as any,
//       },
//       {
//         label: "Soft Play Exit",
//         value: gc.soft_play_exit || 0,
//         color: [8, 145, 178] as any,
//       },
//     ]);
//     drawStatRow(y, [
//       { label: "Party", value: gc.party || 0, color: [192, 38, 211] as any },
//     ]);
//   }

//   /* ── Top Machines — bar chart ────────────────────────────── */
//   if (data.topGames?.length) {
//     const chartHeight = data.topGames.length * (9 + 7) + 40;
//     ensureSpace(23 + chartHeight);
//     y = sectionHeading("Top Machines", y);
//     y = drawBarChart(doc, {
//       x: margin,
//       y,
//       width: contentWidth,
//       rows: data.topGames,
//       valueKey: "amount",
//       labelKey: "deviceName",
//       color: brand,
//     });
//     y += 20;
//   }

//   /* ── Full Game Report ────────────────────────────────────── */
//   if (data.gameReport?.length) {
//     ensureSpace(80);
//     y = sectionHeading("Game Report — Every Machine", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Machine", "Play Count", "Avg / Play", "Amount"]],
//       body: data.gameReport.map((g: any) => [
//         g.deviceName,
//         String(g.playCount),
//         rsAmount(g.avgPerPlay),
//         g.playCount > 0 && g.amount === 0
//           ? `${rsAmount(g.amount)}  !`
//           : rsAmount(g.amount),
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "right" },
//         2: { halign: "right" },
//         3: { halign: "right" },
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Cashier-wise: collection chart + activity table + payment
//      mode table ───────────────────────────────────────────────── */
//   // `total` / `count` are the old (gross) fields; every new field is
//   // read with a fallback so a summary built by an older backend still
//   // renders instead of printing "undefined".
//   const staff: any[] = data.staffBreakdown ?? [];
//   if (staff.length > 0) {
//     const netOf = (c: any) => Number(c.netTotal ?? c.total ?? 0);
//     const chartRows = Math.min(staff.length, 6);
//     const chartHeight = chartRows * (9 + 7) + 40;
//     ensureSpace(23 + chartHeight + 40);
//     y = sectionHeading("Cashier-wise Collection", y);
//     y = drawBarChart(doc, {
//       x: margin,
//       y,
//       width: contentWidth,
//       rows: staff
//         .slice(0, 6)
//         .map((c) => ({ cashierName: c.cashierName, netValue: netOf(c) })),
//       valueKey: "netValue",
//       labelKey: "cashierName",
//       color: SUCCESS,
//     });
//     y += 12;

//     // Activity table: who sold what kind of thing, and what got reversed
//     const tot = staff.reduce(
//       (a, c) => ({
//         newCards: a.newCards + (c.newCards ?? 0),
//         recharges: a.recharges + (c.recharges ?? 0),
//         reissues: a.reissues + (c.reissues ?? 0),
//         reversedAmount: a.reversedAmount + (c.reversedAmount ?? 0),
//         reversedCount: a.reversedCount + (c.reversedCount ?? 0),
//         net: a.net + netOf(c),
//       }),
//       {
//         newCards: 0,
//         recharges: 0,
//         reissues: 0,
//         reversedAmount: 0,
//         reversedCount: 0,
//         net: 0,
//       },
//     );
//     const revText = (amt: number, cnt: number) =>
//       amt > 0 ? `${rsAmount(amt)} (${cnt})` : "—";
//     const actRows: any[] = staff.map((c) => [
//       c.cashierName,
//       String(c.newCards ?? 0),
//       String(c.recharges ?? 0),
//       String(c.reissues ?? 0),
//       revText(c.reversedAmount ?? 0, c.reversedCount ?? 0),
//       rsAmount(netOf(c)),
//     ]);
//     actRows.push([
//       "Total",
//       String(tot.newCards),
//       String(tot.recharges),
//       String(tot.reissues),
//       revText(tot.reversedAmount, tot.reversedCount),
//       rsAmount(tot.net),
//     ]);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Cashier"),
//           H("New Cards", "center"),
//           H("Recharges", "center"),
//           H("Reissues", "center"),
//           H("Reversed", "right"),
//           H("Net Total", "right"),
//         ],
//       ],
//       body: actRows,
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "center" },
//         2: { halign: "center" },
//         3: { halign: "center" },
//         4: { halign: "right" },
//         5: { halign: "right" },
//       },
//       didParseCell: styleLastRow(actRows.length),
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 16;

//     // Payment-mode table: how each cashier's money actually came in
//     const modeOf = (c: any, m: string) => Number(c.byMode?.[m]?.amount ?? 0);
//     const mRows: any[] = staff.map((c) => {
//       const cash = modeOf(c, "CASH");
//       const upi = modeOf(c, "UPI");
//       const card = modeOf(c, "CARD");
//       // Whatever isn't cash/UPI/card (split payments etc.) - computed
//       // as the remainder so every row always adds up to its Net Total.
//       const other = netOf(c) - cash - upi - card;
//       return [
//         c.cashierName,
//         rsAmount(cash),
//         rsAmount(upi),
//         rsAmount(card),
//         rsAmount(other),
//         rsAmount(netOf(c)),
//       ];
//     });
//     const sumCol = (m: string) => staff.reduce((s, c) => s + modeOf(c, m), 0);
//     const tCash = sumCol("CASH");
//     const tUpi = sumCol("UPI");
//     const tCard = sumCol("CARD");
//     mRows.push([
//       "Total",
//       rsAmount(tCash),
//       rsAmount(tUpi),
//       rsAmount(tCard),
//       rsAmount(tot.net - tCash - tUpi - tCard),
//       rsAmount(tot.net),
//     ]);
//     ensureSpace(40 + mRows.length * 22);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [
//         [
//           H("Cashier"),
//           H("Cash", "right"),
//           H("UPI", "right"),
//           H("Card", "right"),
//           H("Other", "right"),
//           H("Net Total", "right"),
//         ],
//       ],
//       body: mRows,
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "right" },
//         2: { halign: "right" },
//         3: { halign: "right" },
//         4: { halign: "right" },
//         5: { halign: "right" },
//       },
//       didParseCell: styleLastRow(mRows.length),
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Tickets & Inventory ──────────────────────────────────── */
//   sectionHeadingWithRows("Tickets & Inventory", [2]);
//   drawStatRow(y, [
//     {
//       label: "Tickets Won",
//       value: data.inventory.ticketsWon.total,
//       sub: `${data.inventory.ticketsWon.count} credits`,
//       color: WARNING,
//     },
//     {
//       label: "Tickets Redeemed",
//       value: data.inventory.ticketsRedeemed.total,
//       sub: `${data.inventory.ticketsRedeemed.count} redemptions`,
//       color: SUCCESS,
//     },
//   ]);

//   if (data.inventory.movements?.length) {
//     ensureSpace(80);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Item", "Change", "Reason"]],
//       body: data.inventory.movements.map((m: any) => [
//         m.itemName,
//         m.changeQty > 0 ? `+${m.changeQty}` : String(m.changeQty),
//         m.reason || "—",
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       willDrawPage: decoratePage,
//     });
//   }

//   /* ── Footer ───────────────────────────────────────────────── */
//   const pageCount = (doc.internal as any).getNumberOfPages();
//   for (let p = 1; p <= pageCount; p++) {
//     doc.setPage(p);
//     doc.setDrawColor(...LINE);
//     doc.setLineWidth(0.6);
//     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
//     doc.setFontSize(7.8);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "All Branches"}`,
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

// function drawBarChart(
//   doc: jsPDF,
//   {
//     x,
//     y,
//     width,
//     rows,
//     valueKey,
//     labelKey,
//     color,
//   }: {
//     x: number;
//     y: number;
//     width: number;
//     rows: any[];
//     valueKey: string;
//     labelKey: string;
//     color: [number, number, number];
//   },
// ) {
//   const barHeight = 9;
//   const gap = 7;
//   const labelWidth = 100;
//   const chartWidth = width - labelWidth - 70;
//   const max = Math.max(...rows.map((r) => r[valueKey]), 1);

//   rows.forEach((row, i) => {
//     const rowY = y + i * (barHeight + gap);
//     doc.setFontSize(8.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...INK);
//     doc.text(
//       truncate(doc, row[labelKey], labelWidth - 6),
//       x,
//       rowY + barHeight - 1.5,
//     );

//     doc.setFillColor(...HAIRLINE);
//     doc.roundedRect(x + labelWidth, rowY, chartWidth, barHeight, 3, 3, "F");
//     const barW = Math.max(2, (row[valueKey] / max) * chartWidth);
//     doc.setFillColor(...color);
//     doc.roundedRect(x + labelWidth, rowY, barW, barHeight, 3, 3, "F");

//     doc.setFontSize(8.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       rsAmount(row[valueKey]),
//       x + labelWidth + chartWidth + 6,
//       rowY + barHeight - 1.5,
//     );
//     doc.setFont(undefined as any, "normal");
//   });

//   return y + rows.length * (barHeight + gap);
// }
// import jsPDF from "jspdf";
// import autoTable from "jspdf-autotable";

// function plainAmount(v: number): string {
//   return Number(v ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
// }
// function rsAmount(v: number): string {
//   return `Rs. ${plainAmount(v)}`;
// }

// const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
// const INK: [number, number, number] = [20, 23, 31];
// const MUTED: [number, number, number] = [78, 84, 98];
// const LINE: [number, number, number] = [214, 214, 226];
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
//     if (!res.ok) {
//       console.warn(
//         `[EOD PDF] Logo fetch failed: HTTP ${res.status} for ${url}`,
//       );
//       return null;
//     }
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
//     console.warn(
//       `[EOD PDF] Logo could not be loaded (likely a CORS/network issue on the logo's host). URL: ${url}`,
//       err,
//     );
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

// export interface EODPdfInput {
//   tenantName: string;
//   tenantLogoUrl?: string | null;
//   tenantColor?: string | null;
//   dateRangeLabel: string;
//   branchLabel: string;
//   data: any; // the exact shape eod.service.ts's getEODSummary returns
// }

// export async function buildEODPdfBuffer(input: EODPdfInput): Promise<Buffer> {
//   const {
//     tenantName,
//     tenantLogoUrl,
//     tenantColor,
//     dateRangeLabel,
//     branchLabel,
//     data,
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

//   const CARD_H = 64;
//   const ROW_GAP = 10;
//   const MAX_PER_ROW = 3;

//   const drawStatCard = (
//     x: number,
//     cardY: number,
//     w: number,
//     item: {
//       label: string;
//       value: string | number;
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
//     doc.text(truncate(doc, String(value), textW), textX, cardY + 39);

//     if (sub) {
//       doc.setFontSize(7.6);
//       doc.setFont(undefined as any, "bold");
//       doc.setTextColor(...MUTED);
//       doc.text(truncate(doc, sub, textW), textX, cardY + 54);
//     }
//   };

//   const statRowsHeight = (itemCount: number) => {
//     const rows = Math.ceil(itemCount / MAX_PER_ROW);
//     return rows * (CARD_H + ROW_GAP);
//   };

//   const drawStatRow = (startY: number, items: any[]) => {
//     let localY = startY;
//     const gap = 8;
//     for (let i = 0; i < items.length; i += MAX_PER_ROW) {
//       const rowItems = items.slice(i, i + MAX_PER_ROW);
//       if (localY + CARD_H > pageHeight - PAGE_BOTTOM_SAFE) {
//         newPage();
//         localY = y;
//       }
//       const w = (contentWidth - gap * (rowItems.length - 1)) / rowItems.length;
//       rowItems.forEach((it, idx) =>
//         drawStatCard(margin + idx * (w + gap), localY, w, it),
//       );
//       localY += CARD_H + ROW_GAP;
//     }
//     y = localY + 10;
//     return y;
//   };

//   const sectionHeadingWithRows = (text: string, itemCounts: number[]) => {
//     const rowsHeight = itemCounts.reduce(
//       (sum, count) => sum + statRowsHeight(count),
//       0,
//     );
//     ensureSpace(23 + rowsHeight);
//     y = sectionHeading(text, y);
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
//     } catch (err) {
//       console.warn("[EOD PDF] jsPDF rejected the logo image data", err);
//     }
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
//   doc.text("Daily Sale / End of Day Report", titleX, y + 5);

//   const branchText = branchLabel || "All Branches";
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
//   doc.text(dateRangeLabel, contentRight, 58, { align: "right" });

//   y = 88;
//   doc.setDrawColor(...HAIRLINE);
//   doc.setLineWidth(0.6);
//   doc.line(margin, y, contentRight, y);
//   y += 26;

//   /* ── Hero: NET Collection primary, Gross secondary ────────── */
//   const heroH = 78;
//   const netW = contentWidth * 0.6;
//   const grossW = contentWidth - netW - 12;

//   const hasReversal = data.financial.moneySaleReversedTotal > 0;
//   doc.setFillColor(
//     ...(hasReversal ? lightTint(WARNING, 0.1) : lightTint(SUCCESS, 0.08)),
//   );
//   doc.roundedRect(margin, y, netW, heroH, 8, 8, "F");
//   doc.setFillColor(...(hasReversal ? WARNING : SUCCESS));
//   doc.roundedRect(margin, y, 5, heroH, 2.5, 2.5, "F");

//   doc.setFontSize(9);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text("NET COLLECTION", margin + inset + 4, y + 22);
//   doc.setFontSize(26);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...(hasReversal ? WARNING : SUCCESS));
//   doc.text(
//     rsAmount(data.financial.netTotalCollection),
//     margin + inset + 4,
//     y + 50,
//   );
//   doc.setFontSize(8.4);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...(hasReversal ? WARNING : MUTED));
//   doc.text(
//     hasReversal
//       ? truncate(
//           doc,
//           `After ${rsAmount(data.financial.moneySaleReversedTotal)} reversed (${data.financial.moneySaleReversedCount} txns)`,
//           netW - inset * 2 - 4,
//         )
//       : "No sale reversals today — this is your final figure",
//     margin + inset + 4,
//     y + 66,
//   );
//   doc.setFont(undefined as any, "normal");

//   const grossX = margin + netW + 12;
//   doc.setFillColor(...CARD_BG);
//   doc.roundedRect(grossX, y, grossW, heroH, 8, 8, "F");
//   doc.setFontSize(8);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...MUTED);
//   doc.text("GROSS (before deductions)", grossX + inset, y + 20);
//   doc.setFontSize(17);
//   doc.setFont(undefined as any, "bold");
//   doc.setTextColor(...brand);
//   doc.text(rsAmount(data.financial.totalCollection), grossX + inset, y + 42);
//   doc.setFont(undefined as any, "normal");

//   if (data.comparison?.changePct != null) {
//     doc.setFontSize(7.6);
//     doc.setFont(undefined as any, "bold");
//     const up = data.comparison.changePct >= 0;
//     doc.setTextColor(...(up ? SUCCESS : DANGER));
//     doc.text(
//       `${up ? "▲" : "▼"} ${Math.abs(data.comparison.changePct)}% vs previous`,
//       grossX + inset,
//       y + 60,
//     );
//     doc.setFont(undefined as any, "normal");
//   }

//   y += heroH + 22;

//   /* ── Collection by Source ────────────────────────────────── */
//   sectionHeadingWithRows("Collection by Source", [2]);
//   const src = data.financial.bySource;
//   drawStatRow(y, [
//     {
//       label: "In-Store (Cashier)",
//       value: rsAmount(src.store.amount),
//       sub: `${src.store.count} transactions`,
//       color: INK,
//     },
//     {
//       label: "App",
//       value: rsAmount(src.online.amount),
//       sub: `${src.online.count} transactions`,
//       color: brand,
//     },
//   ]);

//   /* ── Collection by Payment Mode ─────────────────────────── */
//   ensureSpace(140);
//   y = sectionHeading("Collection by Payment Mode", y);
//   const modeBody = (
//     obj: Record<string, { grossCount: number; netAmount: number }>,
//   ) =>
//     Object.entries(obj).map(([mode, v]) => [
//       mode,
//       String(v.grossCount),
//       rsAmount(v.netAmount),
//     ]);
//   const cardModeRows = modeBody(data.financial.cardCollection.byMode);
//   const directModeRows = modeBody(data.financial.directSale.byMode);

//   const tableStartY = y;
//   autoTable(doc, {
//     startY: tableStartY,
//     margin: { left: margin, right: pageWidth / 2 + 6 },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Card Collection", "Count", "Amount"]],
//     body: cardModeRows.length
//       ? [
//           ...cardModeRows,
//           ["Total", "", rsAmount(data.financial.cardCollection.total)],
//         ]
//       : [["No card collection today", "", "Rs. 0"]],
//     theme: "plain",
//     styles: {
//       cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
//       fontSize: 8.6,
//       textColor: INK,
//       fontStyle: "bold",
//     },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     didParseCell: (d) => {
//       if (d.row.index === cardModeRows.length && cardModeRows.length)
//         d.cell.styles.fontStyle = "bold";
//     },
//     willDrawPage: decoratePage,
//   });
//   const leftFinalY = (doc as any).lastAutoTable.finalY;

//   autoTable(doc, {
//     startY: tableStartY,
//     margin: { left: pageWidth / 2 + 6, right: margin },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Direct Sale", "Count", "Amount"]],
//     body: directModeRows.length
//       ? [
//           ...directModeRows,
//           ["Total", "", rsAmount(data.financial.directSale.total)],
//         ]
//       : [["No direct sale today", "", "Rs. 0"]],
//     theme: "plain",
//     styles: {
//       cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
//       fontSize: 8.6,
//       textColor: INK,
//       fontStyle: "bold",
//     },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const rightFinalY = (doc as any).lastAutoTable.finalY;

//   y = Math.max(leftFinalY, rightFinalY) + 20;

//   /* ── NEW - Direct Sale Breakdown (Inventory / Redemption /
//      Card Reissue), item-wise ───────────────────────────────── */
//   // The EOD report page and email already show this breakdown - the
//   // PDF previously stopped at just the mode-level "Direct Sale"
//   // total above, with no way to see WHICH products were actually
//   // sold. This pulls directSale.lineItems (built in eod.service.ts)
//   // straight into a table, grouped by category.
//   const lineItems: any[] = data.financial.directSale?.lineItems ?? [];
//   if (lineItems.length > 0) {
//     const categoryLabel: Record<string, string> = {
//       inventory: "Inventory",
//       redemption: "Redemption",
//       reissue: "Card Reissue (Lost Card)",
//     };
//     const categoryOrder = ["inventory", "redemption", "reissue"];
//     const rows: any[] = [];
//     for (const cat of categoryOrder) {
//       const items = lineItems.filter((l) => l.category === cat);
//       if (items.length === 0) continue;
//       const subtotal = items.reduce((s, i) => s + i.amount, 0);
//       for (const it of items) {
//         rows.push([
//           it.itemName,
//           categoryLabel[cat],
//           it.mode,
//           `x ${it.qty}`,
//           rsAmount(it.amount),
//         ]);
//       }
//       rows.push([
//         { content: `Subtotal — ${categoryLabel[cat]}`, colSpan: 4 },
//         rsAmount(subtotal),
//       ]);
//     }

//     ensureSpace(80);
//     y = sectionHeading("Direct Sale Breakdown", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Item", "Category", "Mode", "Qty", "Amount"]],
//       body: rows,
//       theme: "striped",
//       styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         3: { halign: "right" },
//         4: { halign: "right" },
//       },
//       didParseCell: (d) => {
//         // FIXED - genuinely a TypeScript indexing issue, not a logic
//         // bug: autoTable's RowInput type doesn't allow direct numeric
//         // indexing without a cast. Casting to any[] first, same
//         // runtime behavior.
//         const rawRow = d.row.raw as any[];
//         if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
//           d.cell.styles.fontStyle = "bold";
//           d.cell.styles.fillColor = CARD_BG;
//         }
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Quick Payment + Package Breakdown ──────────────────── */
//   ensureSpace(110);
//   y = sectionHeading("Quick Payment & Package Sales", y);
//   const qpStartY = y;
//   autoTable(doc, {
//     startY: qpStartY,
//     margin: { left: margin, right: pageWidth / 2 + 6 },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Amount", "Count", "Total"]],
//     body: data.financial.quickPayment?.length
//       ? data.financial.quickPayment.map((r: any) => [
//           rsAmount(r.amount),
//           `x ${r.count}`,
//           rsAmount(r.total),
//         ])
//       : [["No recharges today", "", "Rs. 0"]],
//     theme: "striped",
//     styles: { fontSize: 8.3, textColor: INK },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const qpLeftFinalY = (doc as any).lastAutoTable.finalY;

//   autoTable(doc, {
//     startY: qpStartY,
//     margin: { left: pageWidth / 2 + 6, right: margin },
//     tableWidth: pageWidth / 2 - margin - 6,
//     head: [["Package", "Sold", "Amount"]],
//     body: data.financial.packageBreakdown?.length
//       ? data.financial.packageBreakdown.map((p: any) => [
//           p.packageName,
//           `x ${p.count}`,
//           rsAmount(p.total),
//         ])
//       : [["No packages sold today", "", "Rs. 0"]],
//     theme: "striped",
//     styles: { fontSize: 8.3, textColor: INK },
//     headStyles: TABLE_HEAD(brand),
//     columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
//     willDrawPage: decoratePage,
//   });
//   const qpRightFinalY = (doc as any).lastAutoTable.finalY;

//   y = Math.max(qpLeftFinalY, qpRightFinalY) + 20;

//   /* ── Adjustments & Fees ──────────────────────────────────── */
//   // FIXED - "Reversals" used to combine money AND game reversals
//   // into one number, making it impossible to tell "how much actual
//   // money did we give back" from "how many free replays did we
//   // grant". Now genuinely two separate cards, matching the EOD
//   // report page and email. 6 items total now ([3, 3] instead of
//   // [3, 2]) - sectionHeadingWithRows reserves space for both rows
//   // correctly either way.
//   sectionHeadingWithRows("Adjustments & Fees", [3, 3]);
//   drawStatRow(y, [
//     {
//       label: "Money Reversals",
//       value: rsAmount(data.financial.moneySaleReversedTotal),
//       sub: `${data.financial.moneySaleReversedCount} transactions`,
//       color: DANGER,
//     },
//     {
//       label: "Game Reversals",
//       value: rsAmount(data.financial.gameReversalTotal),
//       sub: `${data.financial.gameReversalCount} sessions`,
//       color: [234, 88, 12] as any,
//     },
//     {
//       label: "Refunds",
//       value: rsAmount(data.financial.refundTotal),
//       color: WARNING,
//     },
//   ]);
//   drawStatRow(y, [
//     {
//       label: "Reissue Fees",
//       value: rsAmount(data.financial.reissueFeeTotal),
//       color: INK,
//     },
//     {
//       label: "Discounts Given",
//       value: rsAmount(data.financial.discounts.total),
//       sub: `${data.financial.discounts.count} used`,
//       color: SUCCESS,
//     },
//     {
//       label: "Split Payments",
//       value: rsAmount(data.financial.splitTender.total),
//       sub: `${data.financial.splitTender.count} transactions`,
//       color: INK,
//     },
//   ]);

//   /* ── Card Issuance ────────────────────────────────────────── */
//   sectionHeadingWithRows("Card Issuance", [3, 2]);
//   drawStatRow(y, [
//     {
//       label: "New Cards Issued",
//       value: data.cardIssuance.newCardsIssued,
//       color: brand,
//     },
//     { label: "Cards Reset", value: data.cardIssuance.cardsReset, color: INK },
//     {
//       label: "New Customers",
//       value: data.cardIssuance.newCustomerCount,
//       sub: `${rsAmount(data.cardIssuance.newCustomerRevenue)} from them`,
//       color: SUCCESS,
//     },
//   ]);
//   drawStatRow(y, [
//     {
//       label: "Returning Revenue",
//       value: rsAmount(data.cardIssuance.returningCustomerRevenue),
//       color: INK,
//     },
//     {
//       label: "VIP Revenue",
//       value: rsAmount(data.cardIssuance.vipRevenue),
//       color: WARNING,
//     },
//   ]);

//   if (data.cardIssuance.cardStock) {
//     ensureSpace(28);
//     const cs = data.cardIssuance.cardStock;
//     const stockColor = cs.outOfStock ? DANGER : cs.lowStock ? WARNING : MUTED;
//     doc.setFillColor(...lightTint(stockColor, 0.12));
//     doc.roundedRect(margin, y - 14, contentWidth, 24, 5, 5, "F");
//     doc.setFontSize(9);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...stockColor);
//     doc.text(
//       `Card stock (${cs.itemName}): ${cs.remaining} left${cs.outOfStock ? " — OUT OF STOCK" : cs.lowStock ? " — running low" : ""}`,
//       margin + 10,
//       y + 2,
//     );
//     doc.setFont(undefined as any, "normal");
//     y += 26;
//   }

//   /* ── Game Card usage — conditional whole section ─────────── */
//   const gc = data.gameCardByType;
//   const gcTotal =
//     (gc?.master || 0) +
//     (gc?.technician || 0) +
//     (gc?.soft_play_exit || 0) +
//     (gc?.party || 0);
//   if (gcTotal > 0) {
//     sectionHeadingWithRows("Game Card Usage", [3, 1]);
//     drawStatRow(y, [
//       { label: "Master", value: gc.master || 0, color: [217, 119, 6] as any },
//       {
//         label: "Technician",
//         value: gc.technician || 0,
//         color: [37, 99, 235] as any,
//       },
//       {
//         label: "Soft Play Exit",
//         value: gc.soft_play_exit || 0,
//         color: [8, 145, 178] as any,
//       },
//     ]);
//     drawStatRow(y, [
//       { label: "Party", value: gc.party || 0, color: [192, 38, 211] as any },
//     ]);
//   }

//   /* ── Top Machines — bar chart ────────────────────────────── */
//   if (data.topGames?.length) {
//     const chartHeight = data.topGames.length * (9 + 7) + 40;
//     ensureSpace(23 + chartHeight);
//     y = sectionHeading("Top Machines", y);
//     y = drawBarChart(doc, {
//       x: margin,
//       y,
//       width: contentWidth,
//       rows: data.topGames,
//       valueKey: "amount",
//       labelKey: "deviceName",
//       color: brand,
//     });
//     y += 20;
//   }

//   /* ── Full Game Report ────────────────────────────────────── */
//   if (data.gameReport?.length) {
//     ensureSpace(80);
//     y = sectionHeading("Game Report — Every Machine", y);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Machine", "Play Count", "Avg / Play", "Amount"]],
//       body: data.gameReport.map((g: any) => [
//         g.deviceName,
//         String(g.playCount),
//         rsAmount(g.avgPerPlay),
//         g.playCount > 0 && g.amount === 0
//           ? `${rsAmount(g.amount)}  !`
//           : rsAmount(g.amount),
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: {
//         1: { halign: "right" },
//         2: { halign: "right" },
//         3: { halign: "right" },
//       },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Cashier collection ──────────────────────────────────── */
//   if (data.staffBreakdown?.length) {
//     const chartRows = Math.min(data.staffBreakdown.length, 6);
//     const chartHeight = chartRows * (9 + 7) + 40;
//     ensureSpace(23 + chartHeight + 40);
//     y = sectionHeading("Cashier-wise Collection", y);
//     y = drawBarChart(doc, {
//       x: margin,
//       y,
//       width: contentWidth,
//       rows: data.staffBreakdown.slice(0, 6),
//       valueKey: "total",
//       labelKey: "cashierName",
//       color: SUCCESS,
//     });
//     y += 12;
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Cashier", "Transactions", "Total"]],
//       body: data.staffBreakdown.map((c: any) => [
//         c.cashierName,
//         String(c.count),
//         rsAmount(c.total),
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
//       willDrawPage: decoratePage,
//     });
//     y = (doc as any).lastAutoTable.finalY + 20;
//   }

//   /* ── Tickets & Inventory ──────────────────────────────────── */
//   sectionHeadingWithRows("Tickets & Inventory", [2]);
//   drawStatRow(y, [
//     {
//       label: "Tickets Won",
//       value: data.inventory.ticketsWon.total,
//       sub: `${data.inventory.ticketsWon.count} credits`,
//       color: WARNING,
//     },
//     {
//       label: "Tickets Redeemed",
//       value: data.inventory.ticketsRedeemed.total,
//       sub: `${data.inventory.ticketsRedeemed.count} redemptions`,
//       color: SUCCESS,
//     },
//   ]);

//   if (data.inventory.movements?.length) {
//     ensureSpace(80);
//     autoTable(doc, {
//       startY: y,
//       margin: { left: margin, right: margin },
//       head: [["Item", "Change", "Reason"]],
//       body: data.inventory.movements.map((m: any) => [
//         m.itemName,
//         m.changeQty > 0 ? `+${m.changeQty}` : String(m.changeQty),
//         m.reason || "—",
//       ]),
//       theme: "striped",
//       styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
//       headStyles: TABLE_HEAD(brand),
//       willDrawPage: decoratePage,
//     });
//   }

//   /* ── Footer ───────────────────────────────────────────────── */
//   const pageCount = (doc.internal as any).getNumberOfPages();
//   for (let p = 1; p <= pageCount; p++) {
//     doc.setPage(p);
//     doc.setDrawColor(...LINE);
//     doc.setLineWidth(0.6);
//     doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
//     doc.setFontSize(7.8);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "All Branches"}`,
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

// function drawBarChart(
//   doc: jsPDF,
//   {
//     x,
//     y,
//     width,
//     rows,
//     valueKey,
//     labelKey,
//     color,
//   }: {
//     x: number;
//     y: number;
//     width: number;
//     rows: any[];
//     valueKey: string;
//     labelKey: string;
//     color: [number, number, number];
//   },
// ) {
//   const barHeight = 9;
//   const gap = 7;
//   const labelWidth = 100;
//   const chartWidth = width - labelWidth - 70;
//   const max = Math.max(...rows.map((r) => r[valueKey]), 1);

//   rows.forEach((row, i) => {
//     const rowY = y + i * (barHeight + gap);
//     doc.setFontSize(8.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...INK);
//     doc.text(
//       truncate(doc, row[labelKey], labelWidth - 6),
//       x,
//       rowY + barHeight - 1.5,
//     );

//     doc.setFillColor(...HAIRLINE);
//     doc.roundedRect(x + labelWidth, rowY, chartWidth, barHeight, 3, 3, "F");
//     const barW = Math.max(2, (row[valueKey] / max) * chartWidth);
//     doc.setFillColor(...color);
//     doc.roundedRect(x + labelWidth, rowY, barW, barHeight, 3, 3, "F");

//     doc.setFontSize(8.6);
//     doc.setFont(undefined as any, "bold");
//     doc.setTextColor(...MUTED);
//     doc.text(
//       rsAmount(row[valueKey]),
//       x + labelWidth + chartWidth + 6,
//       rowY + barHeight - 1.5,
//     );
//     doc.setFont(undefined as any, "normal");
//   });

//   return y + rows.length * (barHeight + gap);
// }

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function plainAmount(v: number): string {
  return Number(v ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}
function rsAmount(v: number): string {
  return `Rs. ${plainAmount(v)}`;
}
// NEW - keeps up to 2 decimals. Used only where a table shows
// original / discount / charged side by side: rounding each to whole
// rupees there can make the three columns visibly fail to add up.
function rsAmountDec(v: number): string {
  return `Rs. ${Number(v ?? 0).toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(Number(v ?? 0)) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

const BRAND_DEFAULT: [number, number, number] = [16, 129, 186];
const INK: [number, number, number] = [20, 23, 31];
const MUTED: [number, number, number] = [78, 84, 98];
const LINE: [number, number, number] = [214, 214, 226];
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
    if (!res.ok) {
      console.warn(
        `[EOD PDF] Logo fetch failed: HTTP ${res.status} for ${url}`,
      );
      return null;
    }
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
    console.warn(
      `[EOD PDF] Logo could not be loaded (likely a CORS/network issue on the logo's host). URL: ${url}`,
      err,
    );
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

// NEW - header cell with explicit alignment, so a right-aligned
// number column gets a right-aligned header too (autoTable otherwise
// leaves the header text left-aligned above right-aligned values).
const H = (label: string, align: "left" | "center" | "right" = "left") => ({
  content: label,
  styles: { halign: align },
});

export interface EODPdfInput {
  tenantName: string;
  tenantLogoUrl?: string | null;
  tenantColor?: string | null;
  dateRangeLabel: string;
  branchLabel: string;
  data: any; // the exact shape eod.service.ts's getEODSummary returns
}

export async function buildEODPdfBuffer(input: EODPdfInput): Promise<Buffer> {
  const {
    tenantName,
    tenantLogoUrl,
    tenantColor,
    dateRangeLabel,
    branchLabel,
    data,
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

  // Any table row whose first cell spans columns (subtotal / total
  // rows) gets bold text on the tinted card background - one shared
  // rule so every table in this report styles its totals the same way.
  const styleSpanRows = (d: any) => {
    const rawRow = d.row.raw as any[];
    if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
      d.cell.styles.fontStyle = "bold";
      d.cell.styles.fillColor = CARD_BG;
    }
  };
  // Same idea for tables whose last row is a plain "Total" row.
  const styleLastRow = (bodyLen: number) => (d: any) => {
    if (d.section === "body" && d.row.index === bodyLen - 1) {
      d.cell.styles.fontStyle = "bold";
      d.cell.styles.fillColor = CARD_BG;
    }
  };

  const CARD_H = 64;
  const ROW_GAP = 10;
  const MAX_PER_ROW = 3;

  const drawStatCard = (
    x: number,
    cardY: number,
    w: number,
    item: {
      label: string;
      value: string | number;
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
    doc.text(truncate(doc, String(value), textW), textX, cardY + 39);

    if (sub) {
      doc.setFontSize(7.6);
      doc.setFont(undefined as any, "bold");
      doc.setTextColor(...MUTED);
      doc.text(truncate(doc, sub, textW), textX, cardY + 54);
    }
  };

  const statRowsHeight = (itemCount: number) => {
    const rows = Math.ceil(itemCount / MAX_PER_ROW);
    return rows * (CARD_H + ROW_GAP);
  };

  const drawStatRow = (startY: number, items: any[]) => {
    let localY = startY;
    const gap = 8;
    for (let i = 0; i < items.length; i += MAX_PER_ROW) {
      const rowItems = items.slice(i, i + MAX_PER_ROW);
      if (localY + CARD_H > pageHeight - PAGE_BOTTOM_SAFE) {
        newPage();
        localY = y;
      }
      const w = (contentWidth - gap * (rowItems.length - 1)) / rowItems.length;
      rowItems.forEach((it, idx) =>
        drawStatCard(margin + idx * (w + gap), localY, w, it),
      );
      localY += CARD_H + ROW_GAP;
    }
    y = localY + 10;
    return y;
  };

  const sectionHeadingWithRows = (text: string, itemCounts: number[]) => {
    const rowsHeight = itemCounts.reduce(
      (sum, count) => sum + statRowsHeight(count),
      0,
    );
    ensureSpace(23 + rowsHeight);
    y = sectionHeading(text, y);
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
    } catch (err) {
      console.warn("[EOD PDF] jsPDF rejected the logo image data", err);
    }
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
  doc.text("Daily Sale / End of Day Report", titleX, y + 5);

  const branchText = branchLabel || "All Branches";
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
  doc.text(dateRangeLabel, contentRight, 58, { align: "right" });

  y = 88;
  doc.setDrawColor(...HAIRLINE);
  doc.setLineWidth(0.6);
  doc.line(margin, y, contentRight, y);
  y += 26;

  /* ── Hero: NET Collection primary, Gross secondary ────────── */
  const heroH = 78;
  const netW = contentWidth * 0.6;
  const grossW = contentWidth - netW - 12;

  const hasReversal = data.financial.moneySaleReversedTotal > 0;
  doc.setFillColor(
    ...(hasReversal ? lightTint(WARNING, 0.1) : lightTint(SUCCESS, 0.08)),
  );
  doc.roundedRect(margin, y, netW, heroH, 8, 8, "F");
  doc.setFillColor(...(hasReversal ? WARNING : SUCCESS));
  doc.roundedRect(margin, y, 5, heroH, 2.5, 2.5, "F");

  doc.setFontSize(9);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...MUTED);
  doc.text("NET COLLECTION", margin + inset + 4, y + 22);
  doc.setFontSize(26);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...(hasReversal ? WARNING : SUCCESS));
  doc.text(
    rsAmount(data.financial.netTotalCollection),
    margin + inset + 4,
    y + 50,
  );
  doc.setFontSize(8.4);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...(hasReversal ? WARNING : MUTED));
  doc.text(
    hasReversal
      ? truncate(
          doc,
          `After ${rsAmount(data.financial.moneySaleReversedTotal)} reversed (${data.financial.moneySaleReversedCount} txns)`,
          netW - inset * 2 - 4,
        )
      : "No sale reversals today — this is your final figure",
    margin + inset + 4,
    y + 66,
  );
  doc.setFont(undefined as any, "normal");

  const grossX = margin + netW + 12;
  doc.setFillColor(...CARD_BG);
  doc.roundedRect(grossX, y, grossW, heroH, 8, 8, "F");
  doc.setFontSize(8);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...MUTED);
  doc.text("GROSS (before deductions)", grossX + inset, y + 20);
  doc.setFontSize(17);
  doc.setFont(undefined as any, "bold");
  doc.setTextColor(...brand);
  doc.text(rsAmount(data.financial.totalCollection), grossX + inset, y + 42);
  doc.setFont(undefined as any, "normal");

  if (data.comparison?.changePct != null) {
    doc.setFontSize(7.6);
    doc.setFont(undefined as any, "bold");
    const up = data.comparison.changePct >= 0;
    doc.setTextColor(...(up ? SUCCESS : DANGER));
    doc.text(
      `${up ? "+" : "-"}${Math.abs(data.comparison.changePct)}% vs previous`,
      grossX + inset,
      y + 60,
    );
    doc.setFont(undefined as any, "normal");
  }

  y += heroH + 22;

  /* ── Collection by Source ────────────────────────────────── */
  sectionHeadingWithRows("Collection by Source", [2]);
  const src = data.financial.bySource;
  drawStatRow(y, [
    {
      label: "In-Store (Cashier)",
      value: rsAmount(src.store.amount),
      sub: `${src.store.count} transactions`,
      color: INK,
    },
    {
      label: "App",
      value: rsAmount(src.online.amount),
      sub: `${src.online.count} transactions`,
      color: brand,
    },
  ]);

  /* ── NEW - New Card Issue vs Recharge ─────────────────────── */
  // The two always add up to the Card Collection total (they are the
  // same money, just sliced by "was this the card's first recharge
  // ever"). Skipped entirely if the backend didn't send the split.
  const kindData = data.financial.cardCollection?.byKind;
  if (kindData) {
    sectionHeadingWithRows("New Card Issue vs Recharge", [3]);
    drawStatRow(y, [
      {
        label: "New Card Issue",
        value: rsAmount(kindData.newCard.netAmount),
        sub: `${kindData.newCard.netCount} cards • ${kindData.newCard.sharePct}% of card sales`,
        color: brand,
      },
      {
        label: "Recharge (existing cards)",
        value: rsAmount(kindData.recharge.netAmount),
        sub: `${kindData.recharge.netCount} recharges • ${kindData.recharge.sharePct}% of card sales`,
        color: SUCCESS,
      },
      {
        label: "Total Card Collection (net)",
        value: rsAmount(data.financial.cardCollection.total),
        sub: `${kindData.newCard.netCount + kindData.recharge.netCount} transactions`,
        color: INK,
      },
    ]);

    const kbm = data.financial.cardCollection.byKindAndMode;
    const kindModes = [
      ...new Set([
        ...Object.keys(kbm?.newCard ?? {}),
        ...Object.keys(kbm?.recharge ?? {}),
      ]),
    ];
    if (kindModes.length > 0) {
      let totNew = 0;
      let totRech = 0;
      const kindRows = kindModes.map((m) => {
        const n = kbm?.newCard?.[m]?.netAmount ?? 0;
        const r = kbm?.recharge?.[m]?.netAmount ?? 0;
        totNew += n;
        totRech += r;
        return [m, rsAmount(n), rsAmount(r), rsAmount(n + r)];
      });
      kindRows.push([
        "Total",
        rsAmount(totNew),
        rsAmount(totRech),
        rsAmount(totNew + totRech),
      ]);
      ensureSpace(40 + kindRows.length * 22);
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [
          [
            H("Payment Mode"),
            H("New Card Issue", "right"),
            H("Recharge", "right"),
            H("Total", "right"),
          ],
        ],
        body: kindRows,
        theme: "striped",
        styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
        headStyles: TABLE_HEAD(brand),
        columnStyles: {
          1: { halign: "right" },
          2: { halign: "right" },
          3: { halign: "right" },
        },
        didParseCell: styleLastRow(kindRows.length),
        willDrawPage: decoratePage,
      });
      y = (doc as any).lastAutoTable.finalY + 20;
    }
  }

  /* ── Collection by Payment Mode ─────────────────────────── */
  ensureSpace(140);
  y = sectionHeading("Collection by Payment Mode", y);
  const modeBody = (
    obj: Record<string, { grossCount: number; netAmount: number }>,
  ) =>
    Object.entries(obj).map(([mode, v]) => [
      mode,
      String(v.grossCount),
      rsAmount(v.netAmount),
    ]);
  const cardModeRows = modeBody(data.financial.cardCollection.byMode);
  const directModeRows = modeBody(data.financial.directSale.byMode);

  const tableStartY = y;
  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin, right: pageWidth / 2 + 6 },
    tableWidth: pageWidth / 2 - margin - 6,
    head: [["Card Collection", "Count", "Amount"]],
    body: cardModeRows.length
      ? [
          ...cardModeRows,
          ["Total", "", rsAmount(data.financial.cardCollection.total)],
        ]
      : [["No card collection today", "", "Rs. 0"]],
    theme: "plain",
    styles: {
      cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
      fontSize: 8.6,
      textColor: INK,
      fontStyle: "bold",
    },
    headStyles: TABLE_HEAD(brand),
    columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
    didParseCell: (d) => {
      if (d.row.index === cardModeRows.length && cardModeRows.length)
        d.cell.styles.fontStyle = "bold";
    },
    willDrawPage: decoratePage,
  });
  const leftFinalY = (doc as any).lastAutoTable.finalY;

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: pageWidth / 2 + 6, right: margin },
    tableWidth: pageWidth / 2 - margin - 6,
    head: [["Direct Sale", "Count", "Amount"]],
    body: directModeRows.length
      ? [
          ...directModeRows,
          ["Total", "", rsAmount(data.financial.directSale.total)],
        ]
      : [["No direct sale today", "", "Rs. 0"]],
    theme: "plain",
    styles: {
      cellPadding: { top: 6, bottom: 6, left: 8, right: 8 },
      fontSize: 8.6,
      textColor: INK,
      fontStyle: "bold",
    },
    headStyles: TABLE_HEAD(brand),
    columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
    willDrawPage: decoratePage,
  });
  const rightFinalY = (doc as any).lastAutoTable.finalY;

  y = Math.max(leftFinalY, rightFinalY) + 20;

  /* ── Direct Sale Breakdown (Inventory / Redemption /
     Card Reissue), item-wise ───────────────────────────────── */
  const lineItems: any[] = data.financial.directSale?.lineItems ?? [];
  if (lineItems.length > 0) {
    const categoryLabel: Record<string, string> = {
      inventory: "Inventory",
      redemption: "Redemption",
      reissue: "Card Reissue (Lost Card)",
    };
    const categoryOrder = ["inventory", "redemption", "reissue"];
    const rows: any[] = [];
    for (const cat of categoryOrder) {
      const items = lineItems.filter((l) => l.category === cat);
      if (items.length === 0) continue;
      const subtotal = items.reduce((s, i) => s + i.amount, 0);
      for (const it of items) {
        rows.push([
          it.itemName,
          categoryLabel[cat],
          it.mode,
          `x ${it.qty}`,
          rsAmount(it.amount),
        ]);
      }
      rows.push([
        { content: `Subtotal — ${categoryLabel[cat]}`, colSpan: 4 },
        rsAmount(subtotal),
      ]);
    }

    ensureSpace(80);
    y = sectionHeading("Direct Sale Breakdown", y);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Item", "Category", "Mode", "Qty", "Amount"]],
      body: rows,
      theme: "striped",
      styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: {
        3: { halign: "right" },
        4: { halign: "right" },
      },
      didParseCell: styleSpanRows,
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 20;
  }

  /* ── Quick Payment + Package Breakdown ──────────────────── */
  ensureSpace(110);
  y = sectionHeading("Quick Payment & Package Sales", y);
  const qpStartY = y;
  autoTable(doc, {
    startY: qpStartY,
    margin: { left: margin, right: pageWidth / 2 + 6 },
    tableWidth: pageWidth / 2 - margin - 6,
    head: [["Amount", "Count", "Total"]],
    body: data.financial.quickPayment?.length
      ? data.financial.quickPayment.map((r: any) => [
          rsAmount(r.amount),
          `x ${r.count}`,
          rsAmount(r.total),
        ])
      : [["No recharges today", "", "Rs. 0"]],
    theme: "striped",
    styles: { fontSize: 8.3, textColor: INK },
    headStyles: TABLE_HEAD(brand),
    columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
    willDrawPage: decoratePage,
  });
  const qpLeftFinalY = (doc as any).lastAutoTable.finalY;

  autoTable(doc, {
    startY: qpStartY,
    margin: { left: pageWidth / 2 + 6, right: margin },
    tableWidth: pageWidth / 2 - margin - 6,
    head: [["Package", "Sold", "Amount"]],
    body: data.financial.packageBreakdown?.length
      ? data.financial.packageBreakdown.map((p: any) => [
          p.packageName,
          `x ${p.count}`,
          rsAmount(p.total),
        ])
      : [["No packages sold today", "", "Rs. 0"]],
    theme: "striped",
    styles: { fontSize: 8.3, textColor: INK },
    headStyles: TABLE_HEAD(brand),
    columnStyles: { 1: { halign: "center" }, 2: { halign: "right" } },
    willDrawPage: decoratePage,
  });
  const qpRightFinalY = (doc as any).lastAutoTable.finalY;

  y = Math.max(qpLeftFinalY, qpRightFinalY) + 20;

  /* ── NEW - Product Breakdown (what was sold, split New Card Issue
     vs Recharge, with qty) ──────────────────────────────────── */
  const pb = data.financial.productBreakdown;
  const pLines: any[] = pb?.lines ?? [];
  if (pLines.length > 0) {
    const kinds = [
      { key: "new_card", label: "New Card Issue", tot: pb.totals?.newCard },
      { key: "recharge", label: "Recharge", tot: pb.totals?.recharge },
    ];
    const pRows: any[] = [];
    for (const k of kinds) {
      const items = pLines.filter((l) => l.kind === k.key);
      if (items.length === 0) continue;
      for (const it of items) {
        // "12 (-1)" = 12 sold net, 1 more was sold and then reversed
        const qtyText =
          it.reversedQty > 0
            ? `${it.netQty} (-${it.reversedQty})`
            : String(it.netQty);
        pRows.push([
          it.name,
          it.discountPct > 0 ? `${it.discountPct}%` : "—",
          rsAmount(it.unitAmount),
          qtyText,
          rsAmount(it.netAmount),
        ]);
      }
      pRows.push([
        { content: `Total — ${k.label}`, colSpan: 3 },
        String(k.tot?.qty ?? 0),
        rsAmount(k.tot?.amount ?? 0),
      ]);
    }
    ensureSpace(80);
    y = sectionHeading("Product Breakdown", y);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [
        [
          H("Product"),
          H("Discount", "center"),
          H("Rate", "right"),
          H("Qty", "right"),
          H("Amount", "right"),
        ],
      ],
      body: pRows,
      theme: "striped",
      styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: {
        1: { halign: "center" },
        2: { halign: "right" },
        3: { halign: "right" },
        4: { halign: "right" },
      },
      didParseCell: styleSpanRows,
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 20;
  }

  /* ── Adjustments & Fees ──────────────────────────────────── */
  sectionHeadingWithRows("Adjustments & Fees", [3, 3]);
  drawStatRow(y, [
    {
      label: "Money Reversals",
      value: rsAmount(data.financial.moneySaleReversedTotal),
      sub: `${data.financial.moneySaleReversedCount} transactions`,
      color: DANGER,
    },
    {
      label: "Game Reversals",
      value: rsAmount(data.financial.gameReversalTotal),
      sub: `${data.financial.gameReversalCount} sessions`,
      color: [234, 88, 12] as any,
    },
    {
      label: "Refunds",
      value: rsAmount(data.financial.refundTotal),
      color: WARNING,
    },
  ]);
  drawStatRow(y, [
    {
      label: "Reissue Fees",
      value: rsAmount(data.financial.reissueFeeTotal),
      color: INK,
    },
    {
      label: "Discounts Given",
      value: rsAmount(data.financial.discounts.total),
      sub: `${data.financial.discounts.count} used`,
      color: SUCCESS,
    },
    {
      label: "Split Payments",
      value: rsAmount(data.financial.splitTender.total),
      sub: `${data.financial.splitTender.count} transactions`,
      color: INK,
    },
  ]);

  /* ── NEW - Discount Breakdown (only on days a discount was
     actually given) ─────────────────────────────────────────── */
  const disc = data.financial.discountBreakdown;
  if (disc?.hasDiscounts && disc.rows?.length) {
    const dRows: any[] = disc.rows.map((r: any) => [
      `${r.discountPct}%`,
      r.cashierName,
      String(r.count),
      rsAmountDec(r.originalAmount),
      rsAmountDec(r.discountAmount),
      rsAmountDec(r.chargedAmount),
    ]);
    dRows.push([
      { content: "Total", colSpan: 2, styles: { halign: "left" } },
      String(disc.totals.count),
      rsAmountDec(disc.totals.originalAmount),
      rsAmountDec(disc.totals.discountAmount),
      rsAmountDec(disc.totals.chargedAmount),
    ]);
    ensureSpace(90);
    y = sectionHeading("Discount Breakdown", y);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [
        [
          H("Discount", "center"),
          H("Given by"),
          H("Count", "center"),
          H("Original", "right"),
          H("Discount", "right"),
          H("Charged", "right"),
        ],
      ],
      body: dRows,
      theme: "striped",
      styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: {
        0: { halign: "center" },
        2: { halign: "center" },
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right" },
      },
      didParseCell: styleSpanRows,
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 20;
  }

  /* ── Card Issuance ────────────────────────────────────────── */
  sectionHeadingWithRows("Card Issuance", [3, 2]);
  drawStatRow(y, [
    {
      label: "New Cards Issued",
      value: data.cardIssuance.newCardsIssued,
      color: brand,
    },
    { label: "Cards Reset", value: data.cardIssuance.cardsReset, color: INK },
    {
      label: "New Customers",
      value: data.cardIssuance.newCustomerCount,
      sub: `${rsAmount(data.cardIssuance.newCustomerRevenue)} from them`,
      color: SUCCESS,
    },
  ]);
  drawStatRow(y, [
    {
      label: "Returning Revenue",
      value: rsAmount(data.cardIssuance.returningCustomerRevenue),
      color: INK,
    },
    {
      label: "VIP Revenue",
      value: rsAmount(data.cardIssuance.vipRevenue),
      color: WARNING,
    },
  ]);

  if (data.cardIssuance.cardStock) {
    ensureSpace(28);
    const cs = data.cardIssuance.cardStock;
    const stockColor = cs.outOfStock ? DANGER : cs.lowStock ? WARNING : MUTED;
    doc.setFillColor(...lightTint(stockColor, 0.12));
    doc.roundedRect(margin, y - 14, contentWidth, 24, 5, 5, "F");
    doc.setFontSize(9);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...stockColor);
    doc.text(
      `Card stock (${cs.itemName}): ${cs.remaining} left${cs.outOfStock ? " — OUT OF STOCK" : cs.lowStock ? " — running low" : ""}`,
      margin + 10,
      y + 2,
    );
    doc.setFont(undefined as any, "normal");
    y += 26;
  }

  /* ── NEW - Card Replacements (only on days a card was replaced) ── */
  const reps: any[] = data.cardIssuance.cardReplacements ?? [];
  if (reps.length > 0) {
    const fmtWhen = (iso: string) =>
      new Date(iso).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      });
    ensureSpace(80);
    y = sectionHeading(`Card Replacements (${reps.length})`, y);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [
        [
          H("Time"),
          H("Card"),
          H("Customer"),
          H("Processed by"),
          H("Mode"),
          H("Fee", "right"),
        ],
      ],
      body: reps.map((r: any) => [
        fmtWhen(r.at),
        r.cardRef,
        r.customerPhoneMasked
          ? `${r.customerName}\n${r.customerPhoneMasked}`
          : r.customerName,
        r.processedBy,
        r.mode,
        r.reversed ? `${rsAmount(r.fee)} (reversed)` : rsAmount(r.fee),
      ]),
      theme: "striped",
      styles: { fontSize: 8.4, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: { 5: { halign: "right" } },
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 20;
  }

  /* ── NEW - Parties. This whole section was MISSING from the PDF
     even though eod.service.ts has always computed and returned
     data.parties/data.migrationInfo - the in-app EOD page
     (EODPartySummary.jsx) has shown this since Phase C, the PDF
     export just never got the matching section added. Mirrors that
     component: stat cards, then every party this window with its
     package/cards/pricing/discount/status, then discount reasons,
     then the separate migration headcount (never folded into any
     revenue figure, same as on-screen). ───────────────────────── */
  const partiesData = data.parties;
  if (partiesData?.rows?.length > 0) {
    const CATEGORY_LABEL_PDF: Record<string, string> = {
      birthday_party: "Birthday",
      anniversary: "Anniversary",
      corporate_event: "Corporate",
      reunion: "Reunion",
      get_together: "Get-together",
      other: "Other",
    };
    const activeP = partiesData.rows.filter((p: any) => p.status === "active");
    const voidedCount = partiesData.totals?.voidedCount ?? 0;
    const highDiscountCount = partiesData.totals?.highDiscountCount ?? 0;

    const statItems: any[] = [
      {
        label: "Parties Today",
        value: partiesData.totals.count,
        color: brand,
      },
      {
        label: "Cards Issued",
        value: partiesData.totals.totalCards,
        color: INK,
      },
      {
        label: "Discount Given",
        value: rsAmount(partiesData.totals.totalDiscount),
        color: SUCCESS,
      },
    ];
    if (highDiscountCount > 0) {
      statItems.push({
        label: "Over 25% Discount",
        value: highDiscountCount,
        color: WARNING,
      });
    }
    if (voidedCount > 0) {
      statItems.push({ label: "Voided", value: voidedCount, color: DANGER });
    }

    sectionHeadingWithRows("Parties", [statItems.length]);
    drawStatRow(y, statItems);

    const pRowsBody = partiesData.rows.map((p: any) => [
      p.status === "voided" ? `${p.label} (voided)` : p.label,
      CATEGORY_LABEL_PDF[p.category] || p.category,
      p.packageName || "Custom",
      `x ${p.cardCount}`,
      rsAmount(p.listTotal),
      p.discountAmount > 0
        ? `- ${rsAmount(p.discountAmount)} (${p.discountPct}%)`
        : "—",
      rsAmount(p.finalTotal),
      p.createdByName || "—",
    ]);
    pRowsBody.push([
      { content: "Total (active)", colSpan: 3 },
      `x ${partiesData.totals.totalCards}`,
      rsAmount(partiesData.totals.totalListValue),
      `- ${rsAmount(partiesData.totals.totalDiscount)}`,
      rsAmount(partiesData.totals.totalFinalValue),
      "",
    ]);

    ensureSpace(80);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [
        [
          H("Party"),
          H("Category"),
          H("Package"),
          H("Cards", "right"),
          H("List", "right"),
          H("Discount", "right"),
          H("Final", "right"),
          H("By"),
        ],
      ],
      body: pRowsBody,
      theme: "striped",
      styles: { fontSize: 8.2, cellPadding: 5.5, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: {
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right" },
        6: { halign: "right" },
      },
      didParseCell: styleSpanRows,
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 14;

    const discountReasons = activeP.filter((p: any) => p.discountReason);
    if (discountReasons.length > 0) {
      ensureSpace(16 + discountReasons.length * 12);
      doc.setFontSize(8.2);
      doc.setFont(undefined as any, "bold");
      doc.setTextColor(...MUTED);
      doc.text("Discount reasons:", margin, y);
      y += 13;
      doc.setFont(undefined as any, "normal");
      for (const p of discountReasons) {
        ensureSpace(12);
        doc.setFontSize(8);
        doc.setTextColor(...INK);
        doc.text(
          truncate(doc, `${p.label}: "${p.discountReason}"`, contentWidth),
          margin + 6,
          y,
        );
        y += 12;
      }
      y += 6;
    }
  }

  if (data.migrationInfo?.migratedToday > 0) {
    ensureSpace(26);
    doc.setFillColor(...CARD_BG);
    doc.roundedRect(margin, y - 14, contentWidth, 24, 5, 5, "F");
    doc.setFontSize(8.6);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...MUTED);
    doc.text(
      `Customers migrated from the old system today: ${data.migrationInfo.migratedToday} (${data.migrationInfo.migratedAllTime} total, all-time)`,
      margin + 10,
      y + 2,
    );
    doc.setFont(undefined as any, "normal");
    y += 30;
  }

  /* ── Game Card usage — conditional whole section ─────────── */
  const gc = data.gameCardByType;
  const gcTotal =
    (gc?.master || 0) +
    (gc?.technician || 0) +
    (gc?.soft_play_exit || 0) +
    (gc?.party || 0);
  if (gcTotal > 0) {
    sectionHeadingWithRows("Game Card Usage", [3, 1]);
    drawStatRow(y, [
      { label: "Master", value: gc.master || 0, color: [217, 119, 6] as any },
      {
        label: "Technician",
        value: gc.technician || 0,
        color: [37, 99, 235] as any,
      },
      {
        label: "Soft Play Exit",
        value: gc.soft_play_exit || 0,
        color: [8, 145, 178] as any,
      },
    ]);
    drawStatRow(y, [
      { label: "Party", value: gc.party || 0, color: [192, 38, 211] as any },
    ]);
  }

  /* ── Top Machines — bar chart ────────────────────────────── */
  if (data.topGames?.length) {
    const chartHeight = data.topGames.length * (9 + 7) + 40;
    ensureSpace(23 + chartHeight);
    y = sectionHeading("Top Machines", y);
    y = drawBarChart(doc, {
      x: margin,
      y,
      width: contentWidth,
      rows: data.topGames,
      valueKey: "amount",
      labelKey: "deviceName",
      color: brand,
    });
    y += 20;
  }

  /* ── Full Game Report ────────────────────────────────────── */
  if (data.gameReport?.length) {
    ensureSpace(80);
    y = sectionHeading("Game Report — Every Machine", y);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Machine", "Play Count", "Avg / Play", "Amount"]],
      body: data.gameReport.map((g: any) => [
        g.deviceName,
        String(g.playCount),
        rsAmount(g.avgPerPlay),
        g.playCount > 0 && g.amount === 0
          ? `${rsAmount(g.amount)}  !`
          : rsAmount(g.amount),
      ]),
      theme: "striped",
      styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
        3: { halign: "right" },
      },
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 20;
  }

  /* ── Cashier-wise: collection chart + activity table + payment
     mode table ───────────────────────────────────────────────── */
  // `total` / `count` are the old (gross) fields; every new field is
  // read with a fallback so a summary built by an older backend still
  // renders instead of printing "undefined".
  const staff: any[] = data.staffBreakdown ?? [];
  if (staff.length > 0) {
    const netOf = (c: any) => Number(c.netTotal ?? c.total ?? 0);
    const chartRows = Math.min(staff.length, 6);
    const chartHeight = chartRows * (9 + 7) + 40;
    ensureSpace(23 + chartHeight + 40);
    y = sectionHeading("Cashier-wise Collection", y);
    y = drawBarChart(doc, {
      x: margin,
      y,
      width: contentWidth,
      rows: staff
        .slice(0, 6)
        .map((c) => ({ cashierName: c.cashierName, netValue: netOf(c) })),
      valueKey: "netValue",
      labelKey: "cashierName",
      color: SUCCESS,
    });
    y += 12;

    // Activity table: who sold what kind of thing, and what got reversed
    const tot = staff.reduce(
      (a, c) => ({
        newCards: a.newCards + (c.newCards ?? 0),
        recharges: a.recharges + (c.recharges ?? 0),
        reissues: a.reissues + (c.reissues ?? 0),
        reversedAmount: a.reversedAmount + (c.reversedAmount ?? 0),
        reversedCount: a.reversedCount + (c.reversedCount ?? 0),
        net: a.net + netOf(c),
      }),
      {
        newCards: 0,
        recharges: 0,
        reissues: 0,
        reversedAmount: 0,
        reversedCount: 0,
        net: 0,
      },
    );
    const revText = (amt: number, cnt: number) =>
      amt > 0 ? `${rsAmount(amt)} (${cnt})` : "—";
    const actRows: any[] = staff.map((c) => [
      c.cashierName,
      String(c.newCards ?? 0),
      String(c.recharges ?? 0),
      String(c.reissues ?? 0),
      revText(c.reversedAmount ?? 0, c.reversedCount ?? 0),
      rsAmount(netOf(c)),
    ]);
    actRows.push([
      "Total",
      String(tot.newCards),
      String(tot.recharges),
      String(tot.reissues),
      revText(tot.reversedAmount, tot.reversedCount),
      rsAmount(tot.net),
    ]);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [
        [
          H("Cashier"),
          H("New Cards", "center"),
          H("Recharges", "center"),
          H("Reissues", "center"),
          H("Reversed", "right"),
          H("Net Total", "right"),
        ],
      ],
      body: actRows,
      theme: "striped",
      styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: {
        1: { halign: "center" },
        2: { halign: "center" },
        3: { halign: "center" },
        4: { halign: "right" },
        5: { halign: "right" },
      },
      didParseCell: styleLastRow(actRows.length),
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 16;

    // Payment-mode table: how each cashier's money actually came in
    const modeOf = (c: any, m: string) => Number(c.byMode?.[m]?.amount ?? 0);
    const mRows: any[] = staff.map((c) => {
      const cash = modeOf(c, "CASH");
      const upi = modeOf(c, "UPI");
      const card = modeOf(c, "CARD");
      // Whatever isn't cash/UPI/card (split payments etc.) - computed
      // as the remainder so every row always adds up to its Net Total.
      const other = netOf(c) - cash - upi - card;
      return [
        c.cashierName,
        rsAmount(cash),
        rsAmount(upi),
        rsAmount(card),
        rsAmount(other),
        rsAmount(netOf(c)),
      ];
    });
    const sumCol = (m: string) => staff.reduce((s, c) => s + modeOf(c, m), 0);
    const tCash = sumCol("CASH");
    const tUpi = sumCol("UPI");
    const tCard = sumCol("CARD");
    mRows.push([
      "Total",
      rsAmount(tCash),
      rsAmount(tUpi),
      rsAmount(tCard),
      rsAmount(tot.net - tCash - tUpi - tCard),
      rsAmount(tot.net),
    ]);
    ensureSpace(40 + mRows.length * 22);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [
        [
          H("Cashier"),
          H("Cash", "right"),
          H("UPI", "right"),
          H("Card", "right"),
          H("Other", "right"),
          H("Net Total", "right"),
        ],
      ],
      body: mRows,
      theme: "striped",
      styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right" },
      },
      didParseCell: styleLastRow(mRows.length),
      willDrawPage: decoratePage,
    });
    y = (doc as any).lastAutoTable.finalY + 20;
  }

  /* ── Tickets & Inventory ──────────────────────────────────── */
  sectionHeadingWithRows("Tickets & Inventory", [2]);
  drawStatRow(y, [
    {
      label: "Tickets Won",
      value: data.inventory.ticketsWon.total,
      sub: `${data.inventory.ticketsWon.count} credits`,
      color: WARNING,
    },
    {
      label: "Tickets Redeemed",
      value: data.inventory.ticketsRedeemed.total,
      sub: `${data.inventory.ticketsRedeemed.count} redemptions`,
      color: SUCCESS,
    },
  ]);

  if (data.inventory.movements?.length) {
    ensureSpace(80);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Item", "Change", "Reason"]],
      body: data.inventory.movements.map((m: any) => [
        m.itemName,
        m.changeQty > 0 ? `+${m.changeQty}` : String(m.changeQty),
        m.reason || "—",
      ]),
      theme: "striped",
      styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      willDrawPage: decoratePage,
    });
  }

  /* ── Footer ───────────────────────────────────────────────── */
  const pageCount = (doc.internal as any).getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.6);
    doc.line(margin, pageHeight - 40, contentRight, pageHeight - 40);
    doc.setFontSize(7.8);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...MUTED);
    doc.text(
      `Generated ${new Date().toLocaleString("en-IN")}  •  ${branchLabel || "All Branches"}`,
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

function drawBarChart(
  doc: jsPDF,
  {
    x,
    y,
    width,
    rows,
    valueKey,
    labelKey,
    color,
  }: {
    x: number;
    y: number;
    width: number;
    rows: any[];
    valueKey: string;
    labelKey: string;
    color: [number, number, number];
  },
) {
  const barHeight = 9;
  const gap = 7;
  const labelWidth = 100;
  const chartWidth = width - labelWidth - 70;
  const max = Math.max(...rows.map((r) => r[valueKey]), 1);

  rows.forEach((row, i) => {
    const rowY = y + i * (barHeight + gap);
    doc.setFontSize(8.6);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...INK);
    doc.text(
      truncate(doc, row[labelKey], labelWidth - 6),
      x,
      rowY + barHeight - 1.5,
    );

    doc.setFillColor(...HAIRLINE);
    doc.roundedRect(x + labelWidth, rowY, chartWidth, barHeight, 3, 3, "F");
    const barW = Math.max(2, (row[valueKey] / max) * chartWidth);
    doc.setFillColor(...color);
    doc.roundedRect(x + labelWidth, rowY, barW, barHeight, 3, 3, "F");

    doc.setFontSize(8.6);
    doc.setFont(undefined as any, "bold");
    doc.setTextColor(...MUTED);
    doc.text(
      rsAmount(row[valueKey]),
      x + labelWidth + chartWidth + 6,
      rowY + barHeight - 1.5,
    );
    doc.setFont(undefined as any, "normal");
  });

  return y + rows.length * (barHeight + gap);
}
