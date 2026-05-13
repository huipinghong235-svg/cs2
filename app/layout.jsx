import '../src/index.css'
import '../src/App.css'

export const metadata = {
  title: '待办事项提醒工具',
  description: '一个本地保存数据的待办事项提醒工具。',
}

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
