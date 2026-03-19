'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ConfigProvider, App as AntdApp } from 'antd';
import { AuthProvider, useAuth } from '@/lib/auth';
import zhCN from 'antd/locale/zh_CN';

const theme = {
  token: {
    colorPrimary: '#1890ff',
  },
};

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [loading, user, router]);

  if (loading) {
    return <div style={{ padding: 50, textAlign: 'center' }}>加载中...</div>;
  }

  return user ? <>{children}</> : null;
}

function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={theme} locale={zhCN}>
      <AntdApp>
        <ProtectedRoute>{children}</ProtectedRoute>
      </AntdApp>
    </ConfigProvider>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <AuthProvider>
          <AdminLayout>{children}</AdminLayout>
        </AuthProvider>
      </body>
    </html>
  );
}
