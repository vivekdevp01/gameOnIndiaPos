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

// // FIXED - the actual logo bug that the frontend already had fixed but
// // this backend copy never received: format was hardcoded to "PNG"
// // regardless of the real file type - a .jpg or .webp logo would
// // silently render blank or corrupted. This now detects the real
// // content-type from the fetch response and passes the matching
// // format to jsPDF, and returns null on any failure so the header
// // below can fall back to a branded initial-letter badge instead of a
// // blank gap.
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

//   // Richer header band (two overlaid rects fake a gradient-ish strip
//   // since jsPDF has no native gradient support).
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

//   // FIXED - the actual overlap bug. Before, ensureSpace() was called
//   // once with a flat guess (e.g. 150pt) regardless of how many rows
//   // of stat cards would actually be drawn - a section needing TWO
//   // rows (e.g. "Adjustments & Fees": 3 items then 2 items) only had
//   // space reserved for one, so the second row could run past the
//   // page bottom or straight into the next section's heading.
//   // statRowsHeight() computes the real height from the actual item
//   // count, and sectionHeadingWithRows() reserves space for the
//   // heading AND every row that will follow it, together, before
//   // drawing anything.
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
//   // FIXED - the actual overlap bug shown in the emailed PDF. Two
//   // side-by-side tables were each drawn with their own autoTable()
//   // call, but only the SECOND call's finalY was ever read afterward -
//   // if the left ("Card Collection") table had more rows than the
//   // right ("Direct Sale") table, the next section started before the
//   // left table's real bottom, overlapping it (exactly what showed up
//   // as "Quick Payment & Package Sales" overlapping the "Total"
//   // row above it). Both finalYs are now captured explicitly and the
//   // LARGER one is used to advance y.
//   ensureSpace(140);
//   y = sectionHeading("Collection by Payment Mode", y);
//   // const modeBody = (obj: Record<string, { amount: number; count: number }>) =>
//   //   Object.entries(obj).map(([mode, v]) => [
//   //     mode,
//   //     String(v.count),
//   //     rsAmount(v.amount),
//   //   ]);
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

//   /* ── Quick Payment + Package Breakdown ──────────────────── */
//   // FIXED - same side-by-side height bug, same fix: capture both
//   // tables' finalY and advance past whichever ran longer.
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
//   sectionHeadingWithRows("Adjustments & Fees", [3, 2]);
//   drawStatRow(y, [
//     {
//       label: "Reversals",
//       value: rsAmount(data.financial.reversalTotal),
//       sub: `${data.financial.reversalCount} transactions`,
//       color: DANGER,
//     },
//     {
//       label: "Refunds",
//       value: rsAmount(data.financial.refundTotal),
//       color: WARNING,
//     },
//     {
//       label: "Reissue Fees",
//       value: rsAmount(data.financial.reissueFeeTotal),
//       color: INK,
//     },
//   ]);
//   drawStatRow(y, [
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
      `${up ? "▲" : "▼"} ${Math.abs(data.comparison.changePct)}% vs previous`,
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

  /* ── NEW - Direct Sale Breakdown (Inventory / Redemption /
     Card Reissue), item-wise ───────────────────────────────── */
  // The EOD report page and email already show this breakdown - the
  // PDF previously stopped at just the mode-level "Direct Sale"
  // total above, with no way to see WHICH products were actually
  // sold. This pulls directSale.lineItems (built in eod.service.ts)
  // straight into a table, grouped by category.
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
      didParseCell: (d) => {
        // FIXED - genuinely a TypeScript indexing issue, not a logic
        // bug: autoTable's RowInput type doesn't allow direct numeric
        // indexing without a cast. Casting to any[] first, same
        // runtime behavior.
        const rawRow = d.row.raw as any[];
        if (rawRow?.[0] && typeof rawRow[0] === "object" && rawRow[0].colSpan) {
          d.cell.styles.fontStyle = "bold";
          d.cell.styles.fillColor = CARD_BG;
        }
      },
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

  /* ── Adjustments & Fees ──────────────────────────────────── */
  // FIXED - "Reversals" used to combine money AND game reversals
  // into one number, making it impossible to tell "how much actual
  // money did we give back" from "how many free replays did we
  // grant". Now genuinely two separate cards, matching the EOD
  // report page and email. 6 items total now ([3, 3] instead of
  // [3, 2]) - sectionHeadingWithRows reserves space for both rows
  // correctly either way.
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

  /* ── Cashier collection ──────────────────────────────────── */
  if (data.staffBreakdown?.length) {
    const chartRows = Math.min(data.staffBreakdown.length, 6);
    const chartHeight = chartRows * (9 + 7) + 40;
    ensureSpace(23 + chartHeight + 40);
    y = sectionHeading("Cashier-wise Collection", y);
    y = drawBarChart(doc, {
      x: margin,
      y,
      width: contentWidth,
      rows: data.staffBreakdown.slice(0, 6),
      valueKey: "total",
      labelKey: "cashierName",
      color: SUCCESS,
    });
    y += 12;
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Cashier", "Transactions", "Total"]],
      body: data.staffBreakdown.map((c: any) => [
        c.cashierName,
        String(c.count),
        rsAmount(c.total),
      ]),
      theme: "striped",
      styles: { fontSize: 8.6, cellPadding: 6, textColor: INK },
      headStyles: TABLE_HEAD(brand),
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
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
