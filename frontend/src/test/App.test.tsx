import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ConditionBadge, PriorityBadge, PerformativeBadge } from '../components/Badges'
import { EcoCollectLogo } from '../components/Logo'
import { AboutPage } from '../pages/AboutPage'
import { CityMap } from '../components/CityMap'

describe('EcoCollect UI components', () => {
  it('renders logo and badges accurately', () => {
    render(
      <div>
        <EcoCollectLogo />
        <ConditionBadge value="CRITICAL" />
        <PriorityBadge value="HIGH" />
        <PerformativeBadge value="PROPOSE" />
      </div>,
    )
    expect(screen.getByLabelText('EcoCollect Logo')).toBeInTheDocument()
    expect(screen.getByText('CRITICAL')).toBeInTheDocument()
    expect(screen.getByText('HIGH')).toBeInTheDocument()
    expect(screen.getByText('PROPOSE')).toBeInTheDocument()
  })

  it('renders CityMap with depot and simulated bin markers', () => {
    render(
      <CityMap
        bins={[
          { bin_id: 'BIN-001', location_name: 'Hospital', x: 2, y: 3, fill_level: 95, condition: 'CRITICAL' },
        ]}
      />,
    )
    expect(screen.getByText('Depot (0,0)')).toBeInTheDocument()
    expect(screen.getByText('BIN-001')).toBeInTheDocument()
  })

  it('renders AboutPage with all three agents and synthetic dataset notice', () => {
    render(<AboutPage />)
    expect(screen.getByText(/BinMonitorAgent/i)).toBeInTheDocument()
    expect(screen.getByText(/SchedulerAgent/i)).toBeInTheDocument()
    expect(screen.getByText(/RouteTruckAgent/i)).toBeInTheDocument()
    expect(screen.getByText(/Synthetic Dataset/i)).toBeInTheDocument()
  })
})
