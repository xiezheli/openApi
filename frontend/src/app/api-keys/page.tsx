'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Switch, Tag, App, Popconfirm, message } from 'antd';
import { PlusOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';
import { apiKeyApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import dayjs from 'dayjs';

export default function ApiKeysPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [fullKey, setFullKey] = useState<string | null>(null);
  const [form] = Form.useForm();
  const { message: antdMessage } = App.useApp();

  const fetchData = async () => {
    try {
      const res = await apiKeyApi.getKeys();
      setData(res.data);
    } catch (error) {
      console.error('Failed to fetch API keys:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (values: any) => {
    try {
      const res = await apiKeyApi.createKey(values.name, values.expiresAt);
      setFullKey(res.data.key);
      setCreateModalVisible(false);
      form.resetFields();
      fetchData();
    } catch (error: any) {
      antdMessage.error(error.response?.data?.error || '创建失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiKeyApi.deleteKey(id);
      antdMessage.success('删除成功');
      fetchData();
    } catch {
      antdMessage.error('删除失败');
    }
  };

  const handleToggle = async (id: string) => {
    try {
      await apiKeyApi.toggleKey(id);
      antdMessage.success('更新成功');
      fetchData();
    } catch {
      antdMessage.error('更新失败');
    }
  };

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    antdMessage.success('已复制到剪贴板');
  };

  const columns = [
    { title: '名称', dataIndex: 'name', key: 'name' },
    { 
      title: 'API Key', 
      dataIndex: 'key', 
      key: 'key',
      render: (key: string) => (
        <span style={{ fontFamily: 'monospace' }}>{key}</span>
      ),
    },
    { 
      title: '状态', 
      dataIndex: 'isActive', 
      key: 'isActive',
      render: (active: boolean) => active ? <Tag color="success">启用</Tag> : <Tag>禁用</Tag>,
    },
    { 
      title: '使用次数', 
      dataIndex: 'usageCount', 
      key: 'usageCount',
    },
    { 
      title: '过期时间', 
      dataIndex: 'expiresAt', 
      key: 'expiresAt',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '永不过期',
    },
    { 
      title: '创建时间', 
      dataIndex: 'createdAt', 
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <>
          <Switch
            size="small"
            checked={record.isActive}
            onChange={() => handleToggle(record.id)}
          />
          <Popconfirm
            title="确定删除此 API Key?"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>
          创建 API Key
        </Button>
      </div>

      <Table dataSource={data} columns={columns} rowKey="id" loading={loading} />

      <Modal
        title="创建 API Key"
        open={createModalVisible}
        onCancel={() => { setCreateModalVisible(false); form.resetFields(); }}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="name" label="名称 (可选)">
            <Input placeholder="给这个 Key 起个名字" />
          </Form.Item>
          <Form.Item name="expiresAt" label="过期时间 (可选)">
            <Input type="datetime-local" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="API Key 已创建"
        open={!!fullKey}
        onCancel={() => setFullKey(null)}
        onOk={() => setFullKey(null)}
        footer={[
          <Button key="copy" type="primary" icon={<CopyOutlined />} onClick={() => fullKey && copyKey(fullKey)}>
            复制
          </Button>,
          <Button key="close" onClick={() => setFullKey(null)}>
            关闭
          </Button>,
        ]}
      >
        <p style={{ color: '#ff4d4f', marginBottom: 16 }}>
          请立即复制保存此 Key，关闭后将无法再次查看完整内容
        </p>
        <Input.Password value={fullKey || ''} readOnly style={{ fontFamily: 'monospace' }} />
      </Modal>
    </div>
  );
}
