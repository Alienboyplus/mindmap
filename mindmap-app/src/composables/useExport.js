import { ref } from 'vue'
import domtoimage from 'dom-to-image'
import jsPDF from 'jspdf'

/**
 * 导出功能组合式函数
 */
export function useExport() {
  const exporting = ref(false)
  const error = ref(null)

  /**
   * 导出为 PNG 图片
   * @param {HTMLElement} element - 要导出的 DOM 元素
   * @param {string} filename - 文件名
   */
  async function exportToPng(element, filename = 'mindmap.png') {
    exporting.value = true
    error.value = null

    try {
      const dataUrl = await domtoimage.toPng(element, {
        bgcolor: '#ffffff',
        quality: 1.0
      })
      downloadFile(dataUrl, filename)
    } catch (e) {
      error.value = e.message
    } finally {
      exporting.value = false
    }
  }

  /**
   * 导出为 JPEG 图片
   */
  async function exportToJpeg(element, filename = 'mindmap.jpg') {
    exporting.value = true
    error.value = null

    try {
      const dataUrl = await domtoimage.toJpeg(element, {
        bgcolor: '#ffffff',
        quality: 0.95
      })
      downloadFile(dataUrl, filename)
    } catch (e) {
      error.value = e.message
    } finally {
      exporting.value = false
    }
  }

  /**
   * 导出为 PDF
   */
  async function exportToPdf(element, filename = 'mindmap.pdf') {
    exporting.value = true
    error.value = null

    try {
      const dataUrl = await domtoimage.toPng(element, {
        bgcolor: '#ffffff'
      })

      const imgData = dataUrl
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      })

      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()

      // 计算图片在 PDF 中的尺寸
      const imgProps = pdf.getImageProperties(imgData)
      const imgWidth = (imgProps.width * pdfWidth) / imgProps.width
      const imgHeight = (imgProps.height * pdfWidth) / imgProps.width

      // 如果图片高度超过页面高度，按比例缩放
      const ratio = Math.min(pdfWidth / imgProps.width, pdfHeight / imgProps.height)
      const finalWidth = imgProps.width * ratio
      const finalHeight = imgProps.height * ratio

      pdf.addImage(imgData, 'PNG', 0, 0, finalWidth, finalHeight)
      pdf.save(filename)
    } catch (e) {
      error.value = e.message
    } finally {
      exporting.value = false
    }
  }

  /**
   * 导出为 JSON 文件
   */
  function exportToJson(data, filename = 'mindmap.json') {
    const jsonStr = JSON.stringify(data, null, 2)
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    downloadFile(url, filename)
    URL.revokeObjectURL(url)
  }

  /**
   * 下载文件辅助函数
   */
  function downloadFile(dataUrl, filename) {
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return {
    exporting,
    error,
    exportToPng,
    exportToJpeg,
    exportToPdf,
    exportToJson
  }
}
