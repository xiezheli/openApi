'use client';

import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, DatePicker, App } from 'antd';
import { RocketOutlined, DollarOutlined, UserOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { usageApi } from '@/lib/api';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

export default function UsagePage() {
  const [stats, setStats] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20 });

  const fetchStats = async () => {
    try {
      const params: any = {};
      if (dateRange) {
        params.startDate = dateRange[0].toISOString();
        params.endDate = dateRange[1].toISOString();
      }
      const res = await usageApi.getStats(params);
      setStats(res.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const fetchLogs = async () => {
    try {
      const params: any = {
        limit: pagination.pageSize,
        offset: (pagination.current - 1) * pagination.pageSize,
      };
      if (dateRange) {
        params.startDate = dateRange[0].toISOString();
        params.endDate = dateRange[1].toISOString();
      }
      const res = await usageApi.getLogs(params);
      setLogs(res.data.logs);
      setTotal(res.data.total);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [dateRange]);

  useEffect(() => {
    fetchLogs();
  }, [pagination, dateRange]);

  const columns = [
    { title: '模型', dataIndex: 'model', key: 'model' },
    { title: '用户', dataIndex: ['user', 'email'], key: 'user' },
    { title: 'API Key', dataIndex: ['apiKey', 'name'], key: 'apiKey' },
    { title: '输入 Token', dataIndex: 'inputTokens', key: 'inputTokens' },
    { title: '输出 Token', dataIndex: 'outputTokens', key: 'outputTokens' },
    { 
      title: '费用', 
      dataIndex: 'cost', 
      key: 'cost',
      render: (cost: number) => `$${cost.toFixed(6)}`,
    },
    { 
      title: '延迟 (ms)', 
      dataIndex: 'latency', 
      key: 'latency',
    },
    { 
      title: '状态', 
      dataIndex: 'status', 
      key: 'status',
      render: (status: string) => status === 'success' ? '成功' : '失败',
    },
    { 
      title: '时间', 
      dataIndex: 'createdAt', 
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <RangePicker onChange={(dates) => setDateRange(dates as any)} />
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="总请求数"
              value={stats?.summary?.totalRequests || 0}
              prefix={<RocketOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="总 Token"
              value={(stats?.summary?.totalInputTokens || 0) + (stats?.summary?.totalOutputTokens || 0)}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="总费用"
              value={stats?.summary?.totalCost || 0}
              prefix={<DollarOutlined />}
              precision={6}
              prefix="$"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic
              title="平均延迟"
              value={Math.round(stats?.summary?.avgLatency || 0)}
              suffix="ms"
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card title="使用明细">
        <Table
          dataSource={logs}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
          }}
        />
      </Card>
    </div>
  );
}
