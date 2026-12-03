import { jsPDF } from 'jspdf'
import type { BucketListItem } from '../types'

export const exportBucketListToPdf = (title: string, items: BucketListItem[]) => {
  const doc = new jsPDF()
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(53, 49, 58)
  doc.text(title || 'My Little Bucket List', 20, 24)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(110, 104, 117)
  doc.text('Dream a little. Do a little. Remember it forever.', 20, 31)

  let y = 44
  items.forEach((item, idx) => {
    if (y > 270) {
      doc.addPage()
      y = 22
    }
    const statusMark = item.status === 'completed' ? '[✓]' : item.status === 'in_progress' ? '[~]' : '[ ]'
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(53, 49, 58)
    doc.text(`${idx + 1}. ${statusMark} ${item.title}`, 20, y)

    y += 6
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(110, 104, 117)
    const meta = [
      item.category_detail?.name,
      item.location,
      item.target_date ? `Target: ${item.target_date}` : '',
      item.estimated_budget ? `Budget: $${item.estimated_budget}` : '',
    ]
      .filter(Boolean)
      .join('  •  ')
    if (meta) {
      doc.text(meta, 26, y)
      y += 5
    }
    y += 4
  })

  doc.save(`${(title || 'little-bucket-list').toLowerCase().replace(/\s+/g, '-')}.pdf`)
}
