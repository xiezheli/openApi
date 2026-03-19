'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, Switch, Tag, App } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { providerApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function ProvidersPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();
  const { message: antdMessage } = App.useApp();

  const isAdmin = user?.role === 'ADMIN';

  const fetchData = async () => {
    if (!isAdmin) return;
    try {
      const res = await providerApi.getProviders();
      setData(res.data);
    } catch (error) {
      console.error('Failed to fetch providers:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isAdmin]);

  const handleSubmit = async (values: any) => {
    try {
      if (editingId) {
        await providerApi.updateProvider(editingId, values);
        antdMessage.success('更新成功');
      } else {
        await providerApi.createProvider(values);
        antdMessage.success('创建成功');
      }
      setModalVisible(false);
      form.resetFields();
      fetchData();
    } catch (error: any) {
      antdMessage.error(error.response?.data?.error || '操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await providerApi.deleteProvider(id);
      antdMessage.success('删除成功');
      fetchData();
    } catch (error) {
      antdMessage.error('删除失败');
    }
  };

  const columns = [
    { title: '名称', dataIndex: 'name', key: 'name' },
    { 
      title: '类型', 
      dataIndex: 'type', 
      key: 'type',
      render: (type: string) => <Tag color="blue">{type}</Tag>,
    },
    { title: 'API 地址', dataIndex: 'baseUrl', key: 'baseUrl' },
    { 
      title: '状态', 
      dataIndex: 'isActive', 
      key: 'isActive',
      render: (active: boolean) => active ? <Tag color="success">启用</Tag> : <Tag>禁用</Tag>,
    },
    { 
      title: '优先级', 
      dataIndex: 'priority', 
      key: 'priority',
    },
    {
      title: '模型数',
      dataIndex: 'models',
      key: 'models',
      render: (models: any[]) => models?.length || 0,
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => {
              setEditingId(record.id);
              form.setFieldsValue(record);
              setModalVisible(true);
            }}
          />
          <Button
            type="link"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record.id)}
          />
        </>
      ),
    },
  ];

  if (!isAdmin) {
    return <div style={{ padding: 24 }}>您没有权限访问此页面</div>;
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => {
          setEditingId(null);
          form.resetFields();
          setModalVisible(true);
        }}>
          添加提供商
        </Button>
      </div>

      <Table dataSource={data} columns={columns} rowKey="id" loading={loading} />

      <Modal
        title={editingId ? '编辑提供商' : '添加提供商'}
        open={modalVisible}
        onCancel={() => { setModalVisible(false); form.resetFields(); }}
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="type" label="类型" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="ANTHROPIC">Anthropic</Select.Option>
              <Select.Option value="OPENAI">OpenAI</Select.Option>
              <Select.Option value="OPENROUTER">OpenRouter</Select.Option>
              <Select.Option value="ZHIPU">Zhipu</Select.Option>
              <Select.Option value="CUSTOM">自定义</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="baseUrl" label="API 地址" rules={[{ required: true, type: 'url' }]}>
            <Input placeholder="https://api.anthropic.com" />
          </Form.Item>
          <Form.Item name="apiKey" label="API Key">
            <Input.Password />
          </Form.Item>
          <Form.Item name="priority" label="优先级" initialValue={0}>
            <Input type="number" />
          </Form.Item>
          <Form.Item name="isActive" label="启用" valuePropName="checked" initialValue={true}>
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
