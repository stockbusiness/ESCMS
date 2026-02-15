export const PARAMS = {
  r_carry: 0.12,
  D_stale: 60,
  delta_m_thr: 0.05,
  drop_thr: 0.30,
  z_thr: 3.5,
  HHI_hi: 0.35,
  top_share_hi: 0.60,

  w_imp: 0.50,
  w_urg: 0.30,
  w_cash: 0.20,

  w_days: 0.40,
  w_n: 0.30,
  w_miss: 0.20,
  w_stab: 0.10,

  z_service: 1.65,

  impact_baseline_yen: 500_000,

  dep_risk_coefficient: 0.05,
  dep_risk_hhi_low: 0.25,
  dep_risk_hhi_high: 0.50,

  epsilon: 1e-8,
} as const;
