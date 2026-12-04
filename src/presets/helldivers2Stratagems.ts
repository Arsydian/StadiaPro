/**
 * Complete Helldivers 2 Stratagem Catalog (113 Stratagems).
 * Maps every Orbital, Eagle, Support Weapon, Backpack, Vehicle, Sentry,
 * Defensive Emplacement/Minefield, and Mission Stratagem to a ready-to-use
 * Gamepad macro template (holding L1 and inputting the D-Pad sequence).
 */

import type { MacroDefinition, MacroStep, VirtualGamepadButton } from '../types/stadia';

export type StratagemCategory =
  | 'Orbital'
  | 'Eagle'
  | 'Support'
  | 'Backpack'
  | 'Vehicle'
  | 'Sentry'
  | 'Defensive'
  | 'Mission';

export const STRATAGEM_CATEGORIES: StratagemCategory[] = [
  'Orbital',
  'Eagle',
  'Support',
  'Backpack',
  'Vehicle',
  'Sentry',
  'Defensive',
  'Mission',
];

export interface StratagemPreset {
  id: string;
  name: string;
  category: StratagemCategory;
  /** Compact direction code using U (Up), D (Down), L (Left), R (Right). */
  code: string;
  /** Human-readable arrow sequence (e.g. "↑ → ↓ ↓ ↓"). */
  arrows: string;
  macro: MacroDefinition;
}

const CODE_TO_BUTTON: Record<string, VirtualGamepadButton> = {
  U: 'dpad_up',
  D: 'dpad_down',
  L: 'dpad_left',
  R: 'dpad_right',
};

const CODE_TO_ARROW: Record<string, string> = {
  U: '↑',
  D: '↓',
  L: '←',
  R: '→',
};

/** Converts a compact directional string (e.g. "RRU") into a full Gamepad MacroDefinition. */
export function buildStratagemFromCode(
  id: string,
  name: string,
  category: StratagemCategory,
  code: string,
  holdButton: VirtualGamepadButton = 'lb',
  pressMs = 45,
  gapMs = 45,
): StratagemPreset {
  const chars = code.split('');
  const arrows = chars.map((c) => CODE_TO_ARROW[c] ?? c).join(' ');
  const steps: MacroStep[] = [
    { kind: 'gamepad_down', button: holdButton },
    { kind: 'delay', ms: 60 },
  ];

  for (const ch of chars) {
    const btn = CODE_TO_BUTTON[ch];
    if (!btn) continue;
    steps.push({ kind: 'gamepad_down', button: btn });
    steps.push({ kind: 'delay', ms: pressMs });
    steps.push({ kind: 'gamepad_up', button: btn });
    steps.push({ kind: 'delay', ms: gapMs });
  }

  steps.push({ kind: 'gamepad_up', button: holdButton });

  return {
    id,
    name,
    category,
    code,
    arrows,
    macro: {
      id,
      name,
      description: `[${category}] Hold L1 → ${arrows}`,
      output_mode: 'gamepad',
      jitter_ms: 8,
      steps,
    },
  };
}

const RAW_STRATAGEMS: ReadonlyArray<[StratagemCategory, string, string, string]> = [
  ['Orbital', 'Orbital 120MM HE Barrage', 'hd2_orbital_120mm_he_barrage', 'RRDLRD'],
  ['Orbital', 'Orbital 380MM HE Barrage', 'hd2_orbital_380mm_he_barrage', 'RDUULDD'],
  ['Orbital', 'Orbital Airburst Strike', 'hd2_orbital_airburst_strike', 'RRR'],
  ['Orbital', 'Orbital EMS Strike', 'hd2_orbital_ems_strike', 'RRLD'],
  ['Orbital', 'Orbital Gas Strike', 'hd2_orbital_gas_strike', 'RRDR'],
  ['Orbital', 'Orbital Gatling Barrage', 'hd2_orbital_gatling_barrage', 'RDLUU'],
  ['Orbital', 'Orbital Laser', 'hd2_orbital_laser', 'RDURD'],
  ['Orbital', 'Orbital Napalm Barrage', 'hd2_orbital_napalm_barrage', 'RRDLRU'],
  ['Orbital', 'Orbital Precision Strike', 'hd2_orbital_precision_strike', 'RRU'],
  ['Orbital', 'Orbital Railcannon Strike', 'hd2_orbital_railcannon_strike', 'RUDDR'],
  ['Orbital', 'Orbital Smoke Strike', 'hd2_orbital_smoke_strike', 'RRDU'],
  ['Orbital', 'Orbital Walking Barrage', 'hd2_orbital_walking_barrage', 'RDRDRD'],
  ['Eagle', 'Eagle 110MM Rocket Pods', 'hd2_eagle_110mm_rocket_pods', 'URUL'],
  ['Eagle', 'Eagle 500KG Bomb', 'hd2_eagle_500kg_bomb', 'URDDD'],
  ['Eagle', 'Eagle Airstrike', 'hd2_eagle_airstrike', 'URDR'],
  ['Eagle', 'Eagle Cluster Bomb', 'hd2_eagle_cluster_bomb', 'URDDR'],
  ['Eagle', 'Eagle Gas Strike', 'hd2_eagle_gas_strike', 'URLR'],
  ['Eagle', 'Eagle Napalm Strike', 'hd2_eagle_napalm_airstrike', 'URDU'],
  ['Eagle', 'Eagle Smoke Strike', 'hd2_eagle_smoke_strike', 'URUD'],
  ['Eagle', 'Eagle Strafing Run', 'hd2_eagle_strafing_run', 'URR'],
  ['Support', 'Airburst Rocket Launcher', 'hd2_airburst_rocket_launcher', 'DUULR'],
  ['Support', 'Anti-Material Rifle', 'hd2_anti_materiel_rifle', 'DLRUD'],
  ['Support', 'Apex', 'hd2_apex', 'DLLUDL'],
  ['Support', 'Arc Thrower', 'hd2_arc_thrower', 'DRDULL'],
  ['Support', 'Autocannon', 'hd2_autocannon', 'DLDUUR'],
  ['Support', 'Belt-fed Grenade Launcher', 'hd2_belt_fed_grenade_launcher', 'DLULUU'],
  ['Support', 'Breaching Hammer', 'hd2_breaching_hammer', 'DLRLU'],
  ['Support', 'Bullet Storm', 'hd2_bullet_storm', 'DLDRUL'],
  ['Support', 'Commando', 'hd2_commando', 'DLUDR'],
  ['Support', 'Cremator', 'hd2_cremator', 'DDRDUU'],
  ['Support', 'De-Escalator', 'hd2_de_escalator', 'DRULR'],
  ['Support', 'Defoliation Tool', 'hd2_defoliation_tool', 'DLRRD'],
  ['Support', 'Epoch', 'hd2_epoch', 'DLULR'],
  ['Support', 'Expendable Anti-Tank', 'hd2_expendable_anti_tank', 'DDLUR'],
  ['Support', 'Expendable Napalm', 'hd2_expendable_napalm', 'DDLUL'],
  ['Support', 'Flamethrower', 'hd2_flamethrower', 'DLUDU'],
  ['Support', 'Grenade Launcher', 'hd2_grenade_launcher', 'DLULD'],
  ['Support', 'Heavy Machine Gun', 'hd2_heavy_machine_gun', 'DLUDD'],
  ['Support', 'Laser Cannon', 'hd2_laser_cannon', 'DLDUL'],
  ['Support', 'Leveller', 'hd2_leveller', 'DDLUD'],
  ['Support', 'Machine Gun', 'hd2_machine_gun', 'DLDUR'],
  ['Support', 'Maxigun', 'hd2_maxigun', 'DLRDUU'],
  ['Support', 'Meltgun', 'hd2_meltgun', 'DLULLD'],
  ['Support', 'Nova', 'hd2_nova', 'DLRDD'],
  ['Support', 'One True Flag', 'hd2_one_true_flag', 'DLRRU'],
  ['Support', 'Quasar Cannon', 'hd2_quasar_cannon', 'DDULR'],
  ['Support', 'Railgun', 'hd2_railgun', 'DRDULR'],
  ['Support', 'Recoilless Rifle', 'hd2_recoilless_rifle', 'DLRRL'],
  ['Support', 'Solo Silo', 'hd2_solo_silo', 'DURDD'],
  ['Support', 'Spear', 'hd2_spear', 'DDUDD'],
  ['Support', 'Speargun', 'hd2_speargun', 'DRDLUR'],
  ['Support', 'Stalwart', 'hd2_stalwart', 'DLDUUL'],
  ['Support', 'Sterilizer', 'hd2_sterilizer', 'DLUDL'],
  ['Support', 'W.A.S.P. Launcher', 'hd2_wasp_launcher', 'DDUDR'],
  ['Backpack', '"Guard Dog"', 'hd2_guard_dog', 'DULURD'],
  ['Backpack', 'Ballistic Shield Backpack', 'hd2_ballistic_shield_backpack', 'DLDDUL'],
  ['Backpack', 'C4 Pack', 'hd2_c4_pack', 'DRUURU'],
  ['Backpack', 'Directional Shield', 'hd2_directional_shield', 'DULRUU'],
  ['Backpack', 'Dog Breath', 'hd2_dog_breath', 'DULURU'],
  ['Backpack', 'Hot Dog', 'hd2_hot_dog', 'DULULL'],
  ['Backpack', 'Hover Pack', 'hd2_hover_pack', 'DUUDLR'],
  ['Backpack', 'Jump Pack', 'hd2_jump_pack', 'DUUDU'],
  ['Backpack', 'K-9', 'hd2_k_9', 'DULURL'],
  ['Backpack', 'Portable Hellbomb', 'hd2_portable_hellbomb', 'DRUUU'],
  ['Backpack', 'Rover', 'hd2_rover', 'DULURR'],
  ['Backpack', 'Shield Generator Pack', 'hd2_shield_generator_pack', 'DULRLR'],
  ['Backpack', 'Supply Pack', 'hd2_supply_pack', 'DLDUUD'],
  ['Backpack', 'Warp Pack', 'hd2_warp_pack', 'DLRDLR'],
  ['Vehicle', 'Bastion', 'hd2_bastion', 'LDRDLDUDU'],
  ['Vehicle', 'Breakthrough Exosuit', 'hd2_breakthrough_exosuit', 'LDRLRDU'],
  ['Vehicle', 'Emancipator Exosuit', 'hd2_emancipator_exosuit', 'LDRULDU'],
  ['Vehicle', 'Fast Recon Vehicle', 'hd2_fast_recon_vehicle', 'LDRDRDU'],
  ['Vehicle', 'Lumberer Exosuit', 'hd2_lumberer_exosuit', 'LDRURLU'],
  ['Vehicle', 'M-104 Incinerator FRV', 'hd2_m_104_incinerator_frv', 'LDRLDUU'],
  ['Vehicle', 'Maelstrom', 'hd2_maelstrom', 'LDRDLDULR'],
  ['Vehicle', 'Patriot Exosuit', 'hd2_patriot_exosuit', 'LDRULDD'],
  ['Vehicle', 'Supply FRV', 'hd2_supply_frv', 'LDLLDUR'],
  ['Sentry', 'Autocannon Sentry', 'hd2_autocannon_sentry', 'DURULU'],
  ['Sentry', 'EMS Mortar Sentry', 'hd2_ems_mortar_sentry', 'DURDR'],
  ['Sentry', 'Flame Sentry', 'hd2_flame_sentry', 'DURDUU'],
  ['Sentry', 'Gas Mortar Sentry', 'hd2_gas_mortar_sentry', 'DURDL'],
  ['Sentry', 'Gatling Sentry', 'hd2_gatling_sentry', 'DURL'],
  ['Sentry', 'Laser Sentry', 'hd2_laser_sentry', 'DURDUR'],
  ['Sentry', 'Machine Gun Sentry', 'hd2_machine_gun_sentry', 'DURRU'],
  ['Sentry', 'Mortar Sentry', 'hd2_mortar_sentry', 'DURRD'],
  ['Sentry', 'Rocket Sentry', 'hd2_rocket_sentry', 'DURRL'],
  ['Defensive', 'Anti-Personnel Minefield', 'hd2_anti_personnel_minefield', 'DLUR'],
  ['Defensive', 'Anti-Tank Emplacement', 'hd2_anti_tank_emplacement', 'DULRRR'],
  ['Defensive', 'Anti-Tank Mines', 'hd2_anti_tank_mines', 'DLUU'],
  ['Defensive', 'Gas Mines', 'hd2_gas_mines', 'DLLR'],
  ['Defensive', 'Grenadier Battlement', 'hd2_grenadier_battlement', 'DRDLR'],
  ['Defensive', 'HMG Emplacement', 'hd2_hmg_emplacement', 'DULRRL'],
  ['Defensive', 'Incendiary Mines', 'hd2_incendiary_mines', 'DLLD'],
  ['Defensive', 'Shield Generator Relay', 'hd2_shield_generator_relay', 'DDLRLR'],
  ['Defensive', 'Tesla Tower', 'hd2_tesla_tower', 'DURULR'],
  ['Mission', 'Call In Super Destroyer', 'hd2_call_in_super_destroyer', 'UUDDLRLR'],
  ['Mission', 'Cargo Container', 'hd2_cargo_container', 'UUDDRD'],
  ['Mission', 'Dark Fluid Vessel', 'hd2_dark_fluid_vessel', 'ULRDUU'],
  ['Mission', 'Eagle Rearm', 'hd2_eagle_rearm', 'UULUR'],
  ['Mission', 'Hellbomb', 'hd2_hellbomb', 'DULDURDU'],
  ['Mission', 'Hive Breaker Drill', 'hd2_hive_breaker_drill_2', 'LUDRDD'],
  ['Mission', 'Link Hellpods To Destroyer', 'hd2_link_hellpods_to_destroyer', 'LRUUU'],
  ['Mission', 'Orbital Illumination Flare', 'hd2_orbital_illumination_flare', 'RRLL'],
  ['Mission', 'Prospecting Drill', 'hd2_prospecting_drill', 'DDLRDD'],
  ['Mission', 'Reinforce', 'hd2_reinforce', 'UDRLU'],
  ['Mission', 'Resupply', 'hd2_resupply', 'DDUR'],
  ['Mission', 'SEAF Artillery', 'hd2_seaf_artillery', 'RUUD'],
  ['Mission', 'Seismic Probe', 'hd2_seismic_probe', 'UULRDD'],
  ['Mission', 'SOS Beacon', 'hd2_sos_beacon', 'UDRU'],
  ['Mission', 'SSSD Delivery', 'hd2_sssd_delivery', 'DDDUU'],
  ['Mission', 'Super Earth Flag', 'hd2_super_earth_flag', 'DUDU'],
  ['Mission', 'Tectonic Drill', 'hd2_tectonic_drill', 'UDUDUD'],
  ['Mission', 'Upload Data', 'hd2_upload_data', 'LRUUU'],
];

/** Full catalog of all 113 prebuilt Helldivers 2 stratagems with metadata and macro steps. */
export const HELLDIVERS_2_STRATAGEMS: StratagemPreset[] = RAW_STRATAGEMS.map(
  ([category, name, id, code]) => buildStratagemFromCode(id, name, category, code),
);
