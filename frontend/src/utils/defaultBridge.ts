import type { Material, StructuralMember, StructuralModel, StructuralNode } from '../types/structural';

export const DEFAULT_MATERIALS: Material[] = [
  {
    id: 'steel',
    name: 'Structural Steel (A36)',
    youngs_modulus: 200e9,
    density: 7850,
  },
  {
    id: 'aluminum',
    name: 'Aluminum Alloy (6061-T6)',
    youngs_modulus: 69e9,
    density: 2700,
  },
  {
    id: 'titanium',
    name: 'Titanium Alloy (Ti-6Al-4V)',
    youngs_modulus: 114e9,
    density: 4430,
  },
];

/**
 * 4-bay Warren Truss Bridge (Span = 24m, Height = 4.5m)
 * Bottom chord nodes: N1 (0,0), N2 (6,0), N3 (12,0), N4 (18,0), N5 (24,0)
 * Top chord nodes: N6 (3,4.5), N7 (9,4.5), N8 (15,4.5), N9 (21,4.5)
 */
export function createDefaultWarrenBridge(): StructuralModel {
  const nodes: StructuralNode[] = [
    { id: 'N1', x: 0, y: 0, support: 'pin', force: { fx: 0, fy: 0 }, additional_mass: 250 },
    { id: 'N2', x: 6, y: 0, support: 'free', force: { fx: 0, fy: 0 }, additional_mass: 250 },
    { id: 'N3', x: 12, y: 0, support: 'free', force: { fx: 0, fy: -100000 }, additional_mass: 250 },
    { id: 'N4', x: 18, y: 0, support: 'free', force: { fx: 0, fy: 0 }, additional_mass: 250 },
    { id: 'N5', x: 24, y: 0, support: 'roller', force: { fx: 0, fy: 0 }, additional_mass: 250 },
    { id: 'N6', x: 3, y: 4.5, support: 'free', force: { fx: 0, fy: 0 }, additional_mass: 150 },
    { id: 'N7', x: 9, y: 4.5, support: 'free', force: { fx: 0, fy: 0 }, additional_mass: 150 },
    { id: 'N8', x: 15, y: 4.5, support: 'free', force: { fx: 0, fy: 0 }, additional_mass: 150 },
    { id: 'N9', x: 21, y: 4.5, support: 'free', force: { fx: 0, fy: 0 }, additional_mass: 150 },
  ];

  const area = 0.0065; // m^2
  const members: StructuralMember[] = [
    // Bottom chord
    { id: 'M1', start_node_id: 'N1', end_node_id: 'N2', material_id: 'steel', area, enabled: true },
    { id: 'M2', start_node_id: 'N2', end_node_id: 'N3', material_id: 'steel', area, enabled: true },
    { id: 'M3', start_node_id: 'N3', end_node_id: 'N4', material_id: 'steel', area, enabled: true },
    { id: 'M4', start_node_id: 'N4', end_node_id: 'N5', material_id: 'steel', area, enabled: true },
    // Top chord
    { id: 'M5', start_node_id: 'N6', end_node_id: 'N7', material_id: 'steel', area, enabled: true },
    { id: 'M6', start_node_id: 'N7', end_node_id: 'N8', material_id: 'steel', area, enabled: true },
    { id: 'M7', start_node_id: 'N8', end_node_id: 'N9', material_id: 'steel', area, enabled: true },
    // Diagonals
    { id: 'M8', start_node_id: 'N1', end_node_id: 'N6', material_id: 'steel', area, enabled: true },
    { id: 'M9', start_node_id: 'N6', end_node_id: 'N2', material_id: 'steel', area, enabled: true },
    { id: 'M10', start_node_id: 'N2', end_node_id: 'N7', material_id: 'steel', area, enabled: true },
    { id: 'M11', start_node_id: 'N7', end_node_id: 'N3', material_id: 'steel', area, enabled: true },
    { id: 'M12', start_node_id: 'N3', end_node_id: 'N8', material_id: 'steel', area, enabled: true },
    { id: 'M13', start_node_id: 'N8', end_node_id: 'N4', material_id: 'steel', area, enabled: true },
    { id: 'M14', start_node_id: 'N4', end_node_id: 'N9', material_id: 'steel', area, enabled: true },
    { id: 'M15', start_node_id: 'N9', end_node_id: 'N5', material_id: 'steel', area, enabled: true },
  ];

  return {
    nodes,
    members,
    materials: DEFAULT_MATERIALS,
    load_case: {
      vehicle_load: 120000, // 120 kN
      vehicle_position: 12.0, // center of span
      deck_node_ids: ['N1', 'N2', 'N3', 'N4', 'N5'],
    },
  };
}
