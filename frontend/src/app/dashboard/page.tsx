'use client';

import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, App } from 'antd';
import {
  UserOutlined,
  KeyOutlined,
  RocketOutlined,
  DollarOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/lib/auth';
import { usageApi, apiKeyApi } from '@/lib/api';
import dayjs from 'dayjs';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, logsRes] = await Promise.all([
          usageApi.getStats(),
          usageApi.getLogs({ limit: 10 }),
        ]);
        setStats(statsRes.data.summary);
        setRecentLogs(logsRes.data.logs);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const columns = [
    { title: '模型', dataIndex: 'model', key: 'model' },
    { title: '输入 Token', dataIndex: 'inputTokens', key: 'inputTokens' },
    { title: '输出 Token', dataIndex: 'outputTokens', key: 'outputTokens' },
    { 
      title: '费用', 
      dataIndex: 'cost', 
      key: 'cost',
      render: (cost: number) => `$${cost.toFixed(6)}`,
    },
    { 
      title: '时间', 
      dataIndex: 'createdAt', 
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <h1>欢迎回来, {user?.name || user?.email}</h1>
      
      <Row gutter={16} style={{ marginTop: 24 }}>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="总请求数"
              value={stats?.totalRequests || 0}
              prefix={<RocketOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="总输入 Token"
              value={stats?.totalInputTokens || 0}
              prefix={<KeyOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="总输出 Token"
              value={stats?.totalOutputTokens || 0}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="总费用"
              value={stats?.totalCost || 0}
              prefix={<DollarOutlined />}
              precision={6}
              prefix="$"
            />
          </Card>
        </Col>
      </Row>

      <Card title="最近使用记录" style={{ marginTop: 24 }}>
        <Table
          dataSource={recentLogs}
          columns={columns}
          rowKey="id"
          pagination={false}
          loading={loading}
        />
      </Card>
    </div>
  );
}
