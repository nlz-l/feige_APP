import { useState, useEffect } from 'react'
import { Card, DatePicker, Spin, Empty, Statistic, Row, Col } from 'antd'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { PieChart, BarChart, LineChart } from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import dayjs, { Dayjs } from 'dayjs'

echarts.use([
  PieChart,
  BarChart,
  LineChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  CanvasRenderer,
])

export default function Statistics() {
  const [stats, setStats] = useState<MonthlyStat[]>([])
  const [loading, setLoading] = useState(true)
  const [month, setMonth] = useState<Dayjs>(dayjs())
  const [trendData, setTrendData] = useState<YearlyTrendItem[]>([])

  useEffect(() => {
    setLoading(true)
    window.api
      .getMonthlyStats(month.year(), month.month() + 1)
      .then((data) => {
        setStats(data)
        setLoading(false)
      })
  }, [month])

  // 加载近12个月趋势数据
  useEffect(() => {
    window.api.getYearlyTrend().then((data) => {
      // 补齐12个月，无数据的月份填0
      const months: YearlyTrendItem[] = []
      for (let i = 11; i >= 0; i--) {
        const m = dayjs().subtract(i, 'month')
        const label = m.format('YYYY-MM')
        const found = data.find((d) => d.month_label === label)
        months.push(found || { month_label: label, expense_total: 0, income_total: 0 })
      }
      setTrendData(months)
    })
  }, [])

  const totalExpense = stats.reduce((sum, s) => sum + s.expense_total, 0)
  const totalIncome = stats.reduce((sum, s) => sum + s.income_total, 0)

  const pieOption = {
    title: {
      text: '分类占比',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'item' as const,
      formatter: '{b}: ¥{c} ({d}%)',
    },
    legend: {
      orient: 'vertical' as const,
      right: 10,
      top: 'center',
      itemWidth: 12,
      itemHeight: 12,
    },
    series: [
      {
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['40%', '55%'],
        avoidLabelOverlap: false,
        padAngle: 2,
        itemStyle: {
          borderRadius: 6,
        },
        label: {
          show: false,
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold',
          },
        },
        data: stats
          .filter((s) => s.expense_total > 0)
          .map((s) => ({
            value: s.expense_total,
            name: `${s.icon} ${s.category_name}`,
          })),
      },
    ],
  }

  const barOption = {
    title: {
      text: '分类排行',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'axis' as const,
      formatter: '{b}: ¥{c}',
    },
    grid: {
      left: '3%',
      right: '10%',
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'value' as const,
      axisLabel: {
        formatter: '¥{value}',
      },
    },
    yAxis: {
      type: 'category' as const,
      data: stats
        .filter((s) => s.expense_total > 0)
        .map((s) => `${s.icon} ${s.category_name}`)
        .reverse(),
      axisLabel: {
        fontSize: 13,
      },
    },
    series: [
      {
        type: 'bar',
        data: stats
          .filter((s) => s.expense_total > 0)
          .map((s) => s.expense_total)
          .reverse(),
        itemStyle: {
          borderRadius: [0, 6, 6, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#1677ff' },
            { offset: 1, color: '#69b1ff' },
          ]),
        },
        barMaxWidth: 30,
      },
    ],
  }

  const lineOption = {
    title: {
      text: '收支趋势（近12个月）',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'axis' as const,
    },
    legend: {
      data: ['支出', '收入'],
      bottom: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      containLabel: true,
    },
    xAxis: {
      type: 'category' as const,
      data: trendData.map((d) => d.month_label),
      boundaryGap: false,
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { formatter: '¥{value}' },
    },
    series: [
      {
        name: '支出',
        type: 'line',
        data: trendData.map((d) => d.expense_total),
        smooth: true,
        lineStyle: { color: '#ff4d4f', width: 2 },
        itemStyle: { color: '#ff4d4f' },
        symbol: 'circle',
        symbolSize: 6,
      },
      {
        name: '收入',
        type: 'line',
        data: trendData.map((d) => d.income_total),
        smooth: true,
        lineStyle: { color: '#52c41a', width: 2 },
        itemStyle: { color: '#52c41a' },
        symbol: 'circle',
        symbolSize: 6,
      },
    ],
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <DatePicker
          picker="month"
          value={month}
          onChange={(d) => setMonth(d || dayjs())}
          allowClear={false}
        />
      </div>

      {loading ? (
        <Spin size="large" style={{ display: 'block', marginTop: 100 }} />
      ) : totalExpense === 0 && totalIncome === 0 ? (
        <Empty description="本月暂无记录" style={{ marginTop: 100 }} />
      ) : (
        <>
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={6}>
              <Card>
                <Statistic
                  title="月度总支出"
                  value={totalExpense}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#ff4d4f' }}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="月度总收入"
                  value={totalIncome}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="月度结余"
                  value={totalIncome - totalExpense}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: totalIncome - totalExpense >= 0 ? '#52c41a' : '#ff4d4f' }}
                />
              </Card>
            </Col>
            <Col span={6}>
              <Card>
                <Statistic
                  title="最大支出类别"
                  value={
                    stats.length > 0 && stats[0].expense_total > 0
                      ? `${stats[0].icon} ${stats[0].category_name}`
                      : '无'
                  }
                  valueStyle={{ fontSize: 16 }}
                />
              </Card>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Card>
                <ReactEChartsCore
                  echarts={echarts}
                  option={pieOption}
                  style={{ height: 350 }}
                  notMerge
                />
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                <ReactEChartsCore
                  echarts={echarts}
                  option={barOption}
                  style={{ height: 350 }}
                  notMerge
                />
              </Card>
            </Col>
          </Row>

          {trendData.length > 0 && (
            <Row gutter={16} style={{ marginTop: 16 }}>
              <Col span={24}>
                <Card>
                  <ReactEChartsCore
                    echarts={echarts}
                    option={lineOption}
                    style={{ height: 350 }}
                    notMerge
                  />
                </Card>
              </Col>
            </Row>
          )}
        </>
      )}
    </div>
  )
}
