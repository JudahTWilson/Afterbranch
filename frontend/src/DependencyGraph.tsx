import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    MarkerType,
    Position,
    useNodesState
} from '@xyflow/react'

import type { Node, Edge } from '@xyflow/react'
import '@xyflow/react/dist/style.css'

type Props = {
    business: {
        employees: number
        production_per_employee: number
        equipment_capacity: number
        supplier_capacity: number
        monthly_demand: number
        selling_price: number
        material_cost: number
        employee_salary: number
        fixed_expenses: number
    }
    simulation: {
        production: number
        revenue: number
        expenses: number
        profit: number
        bottleneck: string
    }
}

const money = (value: number) =>
    value.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2
    })

const units = (value: number) =>
    `${value.toLocaleString()} units`

function DependencyGraph({ business, simulation }: Props) {
    const labor =
        business.employees * business.production_per_employee

    function createNode(
        id: string,
        title: string,
        value: string,
        x: number,
        y: number,
        highlighted = false,
        type = 'default'
    ): Node {
        return {
            id,
            type,
            position: { x, y },
            sourcePosition: Position.Bottom,
            targetPosition: Position.Top,
            data: {
                label: (
                    <div className="dependency-label">
                        <span>{title}</span>
                        <strong>{value}</strong>
                    </div>
                )
            },
            style: {
                background: '#141e29',
                color: '#e2e8f0',
                border: highlighted
                    ? '2px solid #fbbf24'
                    : '1px solid #2dd4bf',
                borderRadius: 10,
                padding: 14,
                width: 180
            }
        }
    }

    const initialNodes: Node[] = [
        createNode(
            'labor', 'Labor capacity', units(labor),
            0, 0, simulation.production === labor, 'input'
        ),
        createNode(
            'equipment', 'Equipment',
            units(business.equipment_capacity),
            220, 0,
            simulation.production === business.equipment_capacity,
            'input'
        ),
        createNode(
            'suppliers', 'Suppliers',
            units(business.supplier_capacity),
            440, 0,
            simulation.production === business.supplier_capacity,
            'input'
        ),
        createNode(
            'demand', 'Customer demand',
            units(business.monthly_demand),
            660, 0,
            simulation.production === business.monthly_demand,
            'input'
        ),
        createNode(
            'production', 'Production',
            units(simulation.production), 330, 150, true
        ),
        createNode(
            'price', 'Selling price',
            money(business.selling_price), 0, 150, false, 'input'
        ),
        createNode(
            'costs', 'Material cost per unit',
            money(business.material_cost), 660, 150, false, 'input'
        ),
        createNode(
            'revenue', 'Monthly revenue',
            money(simulation.revenue), 110, 300
        ),
        createNode(
            'payroll', 'Payroll and fixed costs',
            money(
                business.employees * business.employee_salary
                + business.fixed_expenses
            ),
            660, 300, false, 'input'
        ),
        createNode(
            'expenses', 'Operating expenses',
            money(simulation.expenses), 440, 450
        ),
        createNode(
            'profit', 'Operating profit',
            money(simulation.profit), 220, 600,
            simulation.profit < 0, 'output'
        )
    ]

    const connections = [
        ['labor', 'production'],
        ['equipment', 'production'],
        ['suppliers', 'production'],
        ['demand', 'production'],
        ['production', 'revenue'],
        ['price', 'revenue'],
        ['production', 'expenses'],
        ['costs', 'expenses'],
        ['payroll', 'expenses'],
        ['revenue', 'profit'],
        ['expenses', 'profit']
    ]

    const edges: Edge[] = connections.map(
        ([source, target]) => ({
            id: `${source}-${target}`,
            source,
            target,
            animated: true,
            type: 'smoothstep',
            style: {
                stroke: '#2dd4bf',
                strokeWidth: 1.5
            },
            markerEnd: {
                type: MarkerType.ArrowClosed,
                color: '#2dd4bf'
            }
        })
    )

    const [nodes, , onNodesChange] =
        useNodesState(initialNodes)

    return (
        <div className="dependency-explorer">
            <div className="dependency-legend">
                <span>
                    <i className="legend-normal" />
                    Business dependency
                </span>

                <span>
                    <i className="legend-warning" />
                    Limiting factor or warning
                </span>
            </div>

            <div className="dependency-canvas">
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    fitView
                    fitViewOptions={{ padding: 0.2 }}
                    className="dark"
                    nodesDraggable
                    nodesConnectable={false}
                    deleteKeyCode={null}
                    minZoom={0.2}
                    maxZoom={2}
                >
                    <Background color="#334155" gap={24} />

                    <Controls showInteractive={false} />

                    <MiniMap
                        nodeColor="#2dd4bf"
                        maskColor="rgba(0, 0, 0, 0.5)"
                        pannable
                        zoomable
                    />
                </ReactFlow>
            </div>

            <div className="dependency-summary">
                <strong>
                    Current limiting factor: {simulation.bottleneck}
                </strong>
                <p>
                    Drag nodes to reorganize the map. Modify business
                    inputs and run a simulation to update the results.
                </p>
            </div>
        </div>
    )
}

export default DependencyGraph