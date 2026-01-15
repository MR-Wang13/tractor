import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '升级/拖拉机',
  description: 'TypeScript 全栈升级/拖拉机游戏',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
