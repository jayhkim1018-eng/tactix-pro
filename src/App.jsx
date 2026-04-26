import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Plus, Trash2, Copy, Square, Circle as CircleIcon, Type, Pen, MousePointer2, X, Undo2, Users, Download, Upload, LayoutGrid, ClipboardList, BarChart3, UserPlus, Edit3, Heart, Activity, Search, Library, Save, FolderOpen, MoveRight } from 'lucide-react';

// ---------- 상수 ----------
const FIELD_W = 560;
const FIELD_H = 420;
const MAX_CUTS = 10;
const JERSEY_SCALE = 0.91; // v5 개선 2: 기존 1.3의 70%
const HISTORY_LIMIT = 10;

// v34: 최상위 스코프로 이동 (PhysicalTestDetail에서도 사용)
const createEmptyCut = () => ({ players: {}, balls: {}, cones: {}, hurdles: {}, goals: {}, annotations: {}, ladders: {}, poles: {} });
const MIN_SHAPE_SIZE = 10;
// v10: 저장 파일 포맷 버전
const FILE_FORMAT_VERSION = 5; // v15: 훈련 데이터 슬롯 추가

// v14: 라이브러리 카테고리 (전술용)
const TACTIC_CATEGORIES = [
  { key: 'match',     label: '경기 계획', color: '#22c55e', emoji: '🏆' },
  { key: 'attack',    label: '공격',     color: '#ef4444', emoji: '⚔️' },
  { key: 'defense',   label: '수비',     color: '#3b82f6', emoji: '🛡️' },
  { key: 'setpiece',  label: '세트피스', color: '#a855f7', emoji: '🎯' },
  { key: 'transition', label: '전환',    color: '#eab308', emoji: '⚡' },
  { key: 'other',     label: '기타',     color: '#64748b', emoji: '📌' },
];

// v15: 훈련 드릴 카테고리
const DRILL_CATEGORIES = [
  { key: 'technical',  label: '기술',     color: '#3b82f6', emoji: '⚽' },
  { key: 'tactical',   label: '전술',     color: '#22c55e', emoji: '📋' },
  { key: 'physical',   label: '피지컬',   color: '#ef4444', emoji: '💪' },
  { key: 'setpiece',   label: '세트피스', color: '#a855f7', emoji: '🎯' },
  { key: 'warmup',     label: '웜업',     color: '#eab308', emoji: '🔥' },
  { key: 'recovery',   label: '회복',     color: '#06b6d4', emoji: '🧊' },
  { key: 'other',      label: '기타',     color: '#64748b', emoji: '📌' },
];

const DRILL_INTENSITIES = [
  { key: 'low',    label: '저강도', color: '#22c55e', emoji: '🟢' },
  { key: 'medium', label: '중강도', color: '#eab308', emoji: '🟡' },
  { key: 'high',   label: '고강도', color: '#ef4444', emoji: '🔴' },
];

// v33: 피지컬 테스트 기본 항목
const DEFAULT_PHYSICAL_TESTS = [
  {
    id: 'test_505',
    name: 'Agility 505 Test',
    icon: '⚡',
    category: 'agility',
    desc: '5m 왕복 후 5m 전진하는 민첩성 테스트. 낮을수록 우수.',
    unit: '초',
    lowerIsBetter: true,
    fields: [
      { key: 'trial1', label: '1차 기록 (초)', type: 'number', placeholder: '예: 2.35' },
      { key: 'trial2', label: '2차 기록 (초)', type: 'number', placeholder: '예: 2.31' },
      { key: 'best',   label: '최고 기록 (초)', type: 'number', placeholder: '자동 계산 또는 직접 입력' },
      { key: 'note',   label: '비고', type: 'text', placeholder: '특이사항' },
    ],
    color: '#f97316',
  },
  {
    id: 'test_yoyo',
    name: 'Yo-Yo Intermittent Test',
    icon: '🔄',
    category: 'endurance',
    desc: '인터벌 셔틀런으로 유산소 체력 측정. 레벨과 셔틀 수로 기록.',
    unit: 'Level / Shuttle',
    lowerIsBetter: false,
    fields: [
      { key: 'level',    label: '레벨',    type: 'number', placeholder: '예: 2' },
      { key: 'shuttles', label: '셔틀 수', type: 'number', placeholder: '예: 14' },
      { key: 'distance', label: '거리 (m)', type: 'number', placeholder: '예: 1120' },
      { key: 'note',     label: '비고', type: 'text', placeholder: '특이사항' },
    ],
    color: '#3b82f6',
  },
  {
    id: 'test_sprint_40',
    name: '40m 스프린트',
    icon: '💨',
    category: 'speed',
    desc: '40m 직선 스프린트 최고 속도 측정. 낮을수록 우수.',
    unit: '초',
    lowerIsBetter: true,
    fields: [
      { key: 'trial1', label: '1차 기록 (초)', type: 'number', placeholder: '예: 5.12' },
      { key: 'trial2', label: '2차 기록 (초)', type: 'number', placeholder: '예: 5.08' },
      { key: 'best',   label: '최고 기록 (초)', type: 'number', placeholder: '자동 계산 또는 직접 입력' },
      { key: 'note',   label: '비고', type: 'text', placeholder: '특이사항' },
    ],
    color: '#eab308',
  },
  {
    id: 'test_vertical',
    name: '수직 점프 (CMJ)',
    icon: '🦘',
    category: 'power',
    desc: 'Counter Movement Jump. 순발력과 하체 근력 측정. 높을수록 우수.',
    unit: 'cm',
    lowerIsBetter: false,
    fields: [
      { key: 'trial1', label: '1차 기록 (cm)', type: 'number', placeholder: '예: 52' },
      { key: 'trial2', label: '2차 기록 (cm)', type: 'number', placeholder: '예: 55' },
      { key: 'best',   label: '최고 기록 (cm)', type: 'number', placeholder: '자동 계산 또는 직접 입력' },
      { key: 'note',   label: '비고', type: 'text', placeholder: '특이사항' },
    ],
    color: '#22c55e',
  },
  {
    id: 'test_cooper',
    name: '쿠퍼 테스트 (12분 달리기)',
    icon: '🏃',
    category: 'endurance',
    desc: '12분 동안 최대한 달린 거리 측정. 유산소 능력 평가.',
    unit: 'm',
    lowerIsBetter: false,
    fields: [
      { key: 'distance', label: '달린 거리 (m)', type: 'number', placeholder: '예: 2800' },
      { key: 'laps',     label: '바퀴 수 (400m 트랙)', type: 'number', placeholder: '예: 7' },
      { key: 'note',     label: '비고', type: 'text', placeholder: '특이사항' },
    ],
    color: '#8b5cf6',
  },
];

const PHYSICAL_CATEGORIES = [
  { key: 'all',       label: '전체',    emoji: '📊', color: '#94a3b8' },
  { key: 'speed',     label: '스피드',  emoji: '💨', color: '#eab308' },
  { key: 'agility',   label: '민첩성',  emoji: '⚡', color: '#f97316' },
  { key: 'endurance', label: '지구력',  emoji: '🔄', color: '#3b82f6' },
  { key: 'power',     label: '파워',    emoji: '🦘', color: '#22c55e' },
  { key: 'custom',    label: '커스텀',  emoji: '⚙️', color: '#8b5cf6' },
];
const POSITIONS = ['GK', 'CB', 'LB', 'RB', 'LWB', 'RWB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST', 'CF'];
const POSITION_GROUPS = {
  GK: { label: '골키퍼', color: '#fbbf24' },
  DF: { label: '수비수', color: '#3b82f6', positions: ['CB', 'LB', 'RB', 'LWB', 'RWB'] },
  MF: { label: '미드필더', color: '#22c55e', positions: ['CDM', 'CM', 'CAM', 'LM', 'RM'] },
  FW: { label: '공격수', color: '#ef4444', positions: ['LW', 'RW', 'ST', 'CF'] },
};

// v12: 능력치 기본 템플릿 (코치가 편집 가능)
// unit: 측정 단위
// min20 / min1: 20점에 해당하는 값 / 1점에 해당하는 값
// lowerIsBetter: true면 낮을수록 좋음(예: 스프린트 시간)
const DEFAULT_ATTRIBUTES = [
  { key: 'pace',      label: '속도',   unit: '초(40m)',    min1: 6.5,  min20: 4.5,  lowerIsBetter: true  },
  { key: 'stamina',   label: '체력',   unit: 'm(쿠퍼)',    min1: 1800, min20: 3400, lowerIsBetter: false },
  { key: 'shooting',  label: '슈팅',   unit: '점수',       min1: 1,    min20: 20,   lowerIsBetter: false },
  { key: 'dribbling', label: '드리블', unit: '점수',       min1: 1,    min20: 20,   lowerIsBetter: false },
  { key: 'passing',   label: '패스',   unit: '점수',       min1: 1,    min20: 20,   lowerIsBetter: false },
  { key: 'defending', label: '수비',   unit: '점수',       min1: 1,    min20: 20,   lowerIsBetter: false },
];

// 이모지 피커용 기본 세트
// v41: 이모지 제거됨 — ATTR_ICONS 불필요

const CONDITION_OPTIONS = [
  { value: 'good',    label: '좋음', color: '#22c55e', emoji: '🟢' },
  { value: 'normal',  label: '보통', color: '#eab308', emoji: '🟡' },
  { value: 'poor',    label: '나쁨', color: '#f97316', emoji: '🟠' },
  { value: 'injured', label: '부상', color: '#ef4444', emoji: '🔴' },
];

// 포지션을 그룹으로 매핑
const getPositionGroup = (pos) => {
  if (pos === 'GK') return 'GK';
  if (POSITION_GROUPS.DF.positions.includes(pos)) return 'DF';
  if (POSITION_GROUPS.MF.positions.includes(pos)) return 'MF';
  if (POSITION_GROUPS.FW.positions.includes(pos)) return 'FW';
  return 'MF';
};

const DEFAULT_TEAMS = {
  A: { stripe1: '#e11d48', stripe2: '#ffffff', text: '#111827', gkStripe1: '#f97316', gkStripe2: '#fed7aa', gkText: '#111827' },
  B: { stripe1: '#1d4ed8', stripe2: '#93c5fd', text: '#ffffff',  gkStripe1: '#eab308', gkStripe2: '#fef08a', gkText: '#111827' },
  C: { stripe1: '#111827', stripe2: '#374151', text: '#fbbf24',  gkStripe1: '#7c3aed', gkStripe2: '#c4b5fd', gkText: '#ffffff' },
  D: { stripe1: '#16a34a', stripe2: '#bbf7d0', text: '#052e16',  gkStripe1: '#ec4899', gkStripe2: '#fbcfe8', gkText: '#111827' },
};

const TEAM_KEYS = ['A', 'B', 'C', 'D'];

// v7 개선 1: 팀별 경로 색상
const TEAM_PATH_COLORS = {
  A: '#ffffff', // 흰색
  B: '#0f172a', // 검정
  C: '#ef4444', // 빨강
  D: '#fbbf24', // 노랑
};

// v29: 포메이션 배치 방향에 따라 좌/우 역할명을 뒤집는 헬퍼
// left 배치(오른쪽 공격) 시 FORMATIONS 데이터의 L/R이 뒤바뀌므로 flip 필요
const ROLE_FLIP_MAP = {
  LB: 'RB', RB: 'LB',
  LWB: 'RWB', RWB: 'LWB',
  LM: 'RM', RM: 'LM',
  LW: 'RW', RW: 'LW',
  LAM: 'RAM', RAM: 'LAM',
  LCB: 'RCB', RCB: 'LCB',
};
const flipRole = (role) => ROLE_FLIP_MAP[role] || role;

// ---------- 포메이션 프리셋 ----------
// 각 프리셋은 11명의 상대 좌표 (0~1 범위, 필드의 왼쪽 절반 기준)
// x: 0=자기 골대, 1=하프라인 / y: 0=위쪽 사이드라인, 1=아래쪽 사이드라인
// 배치 시 좌우 반전이 필요하면 적용 시 처리
const FORMATIONS = {
  '4-3-3': {
    label: '4-3-3',
    desc: '공격적 3톱',
    positions: [
      { x: 0.07, y: 0.50, role: 'GK' },
      { x: 0.25, y: 0.18, role: 'RB' },
      { x: 0.28, y: 0.38, role: 'RCB' },
      { x: 0.28, y: 0.62, role: 'LCB' },
      { x: 0.25, y: 0.82, role: 'LB' },
      { x: 0.50, y: 0.30, role: 'RCM' },
      { x: 0.48, y: 0.50, role: 'CM' },
      { x: 0.50, y: 0.70, role: 'LCM' },
      { x: 0.78, y: 0.20, role: 'RW' },
      { x: 0.82, y: 0.50, role: 'ST' },
      { x: 0.78, y: 0.80, role: 'LW' },
    ],
  },
  '4-4-2': {
    label: '4-4-2',
    desc: '클래식 밸런스',
    positions: [
      { x: 0.07, y: 0.50, role: 'GK' },
      { x: 0.25, y: 0.18, role: 'RB' },
      { x: 0.28, y: 0.38, role: 'RCB' },
      { x: 0.28, y: 0.62, role: 'LCB' },
      { x: 0.25, y: 0.82, role: 'LB' },
      { x: 0.52, y: 0.18, role: 'RM' },
      { x: 0.50, y: 0.40, role: 'RCM' },
      { x: 0.50, y: 0.60, role: 'LCM' },
      { x: 0.52, y: 0.82, role: 'LM' },
      { x: 0.78, y: 0.38, role: 'RST' },
      { x: 0.78, y: 0.62, role: 'LST' },
    ],
  },
  '4-2-3-1': {
    label: '4-2-3-1',
    desc: '모던 점유',
    positions: [
      { x: 0.07, y: 0.50, role: 'GK' },
      { x: 0.25, y: 0.18, role: 'RB' },
      { x: 0.28, y: 0.38, role: 'RCB' },
      { x: 0.28, y: 0.62, role: 'LCB' },
      { x: 0.25, y: 0.82, role: 'LB' },
      { x: 0.46, y: 0.38, role: 'RDM' },
      { x: 0.46, y: 0.62, role: 'LDM' },
      { x: 0.68, y: 0.22, role: 'RAM' },
      { x: 0.66, y: 0.50, role: 'CAM' },
      { x: 0.68, y: 0.78, role: 'LAM' },
      { x: 0.84, y: 0.50, role: 'ST' },
    ],
  },
  '3-4-3': {
    label: '3-4-3',
    desc: '공격적 변형',
    positions: [
      { x: 0.07, y: 0.50, role: 'GK' },
      { x: 0.25, y: 0.30, role: 'RCB' },
      { x: 0.23, y: 0.50, role: 'CB' },
      { x: 0.25, y: 0.70, role: 'LCB' },
      { x: 0.48, y: 0.15, role: 'RWB' },
      { x: 0.48, y: 0.40, role: 'RCM' },
      { x: 0.48, y: 0.60, role: 'LCM' },
      { x: 0.48, y: 0.85, role: 'LWB' },
      { x: 0.78, y: 0.22, role: 'RW' },
      { x: 0.82, y: 0.50, role: 'ST' },
      { x: 0.78, y: 0.78, role: 'LW' },
    ],
  },
  '3-2-3-2': {
    label: '3-2-3-2',
    desc: '라인 빌드업',
    positions: [
      { x: 0.07, y: 0.50, role: 'GK' },
      { x: 0.25, y: 0.28, role: 'RCB' },
      { x: 0.23, y: 0.50, role: 'CB' },
      { x: 0.25, y: 0.72, role: 'LCB' },
      { x: 0.44, y: 0.38, role: 'RDM' },
      { x: 0.44, y: 0.62, role: 'LDM' },
      { x: 0.65, y: 0.22, role: 'RAM' },
      { x: 0.63, y: 0.50, role: 'CAM' },
      { x: 0.65, y: 0.78, role: 'LAM' },
      { x: 0.84, y: 0.40, role: 'RST' },
      { x: 0.84, y: 0.60, role: 'LST' },
    ],
  },
  '2-3-2-3': {
    label: '2-3-2-3',
    desc: '극단적 공격',
    positions: [
      { x: 0.07, y: 0.50, role: 'GK' },
      { x: 0.24, y: 0.38, role: 'RCB' },
      { x: 0.24, y: 0.62, role: 'LCB' },
      { x: 0.42, y: 0.22, role: 'RWB' },
      { x: 0.42, y: 0.50, role: 'DM' },
      { x: 0.42, y: 0.78, role: 'LWB' },
      { x: 0.60, y: 0.38, role: 'RCM' },
      { x: 0.60, y: 0.62, role: 'LCM' },
      { x: 0.82, y: 0.22, role: 'RW' },
      { x: 0.84, y: 0.50, role: 'ST' },
      { x: 0.82, y: 0.78, role: 'LW' },
    ],
  },
};

// ---------- 유틸 ----------
const uid = () => Math.random().toString(36).slice(2, 10);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

// ---------- 필드 ----------
// v7 개선 2: mode = 'default' | 'tactical'
// 'tactical': 하프라인 기준 좌/우 각각 가로 4 x 세로 4 = 16구획, 전체 32구획
const FieldBackground = ({ bgColor, mode = 'default' }) => (
  <g>
    {Array.from({ length: 14 }).map((_, i) => (
      <rect
        key={i}
        x={(FIELD_W / 14) * i}
        y={0}
        width={FIELD_W / 14}
        height={FIELD_H}
        fill={i % 2 === 0 ? bgColor : `color-mix(in srgb, ${bgColor} 88%, #000)`}
      />
    ))}
    <rect x={6} y={6} width={FIELD_W - 12} height={FIELD_H - 12} fill="none" stroke="#ffffff" strokeWidth="2" />
    <line x1={FIELD_W / 2} y1={6} x2={FIELD_W / 2} y2={FIELD_H - 6} stroke="#ffffff" strokeWidth="2" />
    <circle cx={FIELD_W / 2} cy={FIELD_H / 2} r={55} fill="none" stroke="#ffffff" strokeWidth="2" />
    <circle cx={FIELD_W / 2} cy={FIELD_H / 2} r={3} fill="#ffffff" />
    <rect x={6} y={(FIELD_H - 160) / 2} width={70} height={160} fill="none" stroke="#ffffff" strokeWidth="2" />
    <rect x={6} y={(FIELD_H - 70) / 2} width={28} height={70} fill="none" stroke="#ffffff" strokeWidth="2" />
    <circle cx={55} cy={FIELD_H / 2} r={2.5} fill="#ffffff" />
    <rect x={FIELD_W - 76} y={(FIELD_H - 160) / 2} width={70} height={160} fill="none" stroke="#ffffff" strokeWidth="2" />
    <rect x={FIELD_W - 34} y={(FIELD_H - 70) / 2} width={28} height={70} fill="none" stroke="#ffffff" strokeWidth="2" />
    <circle cx={FIELD_W - 55} cy={FIELD_H / 2} r={2.5} fill="#ffffff" />
    <rect x={0} y={(FIELD_H - 50) / 2} width={6} height={50} fill="#ffffff" opacity="0.8" />
    <rect x={FIELD_W - 6} y={(FIELD_H - 50) / 2} width={6} height={50} fill="#ffffff" opacity="0.8" />

    {/* v7 개선 2: 전술 격자 오버레이 — 좌/우 각 4x4 = 총 32구획 */}
    {mode === 'tactical' && (
      <g pointerEvents="none">
        {/* 세로선 3개씩 (좌측/우측 각각, 하프라인은 이미 있음) */}
        {[1, 2, 3].map((i) => {
          const leftX = 6 + (FIELD_W / 2 - 6) * (i / 4);
          const rightX = FIELD_W / 2 + (FIELD_W / 2 - 6) * (i / 4);
          return (
            <g key={`v-${i}`}>
              <line x1={leftX} y1={6} x2={leftX} y2={FIELD_H - 6} stroke="#ffffff" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
              <line x1={rightX} y1={6} x2={rightX} y2={FIELD_H - 6} stroke="#ffffff" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            </g>
          );
        })}
        {/* 가로선 3개 (전체 필드 공통) */}
        {[1, 2, 3].map((i) => {
          const y = 6 + (FIELD_H - 12) * (i / 4);
          return (
            <line key={`h-${i}`} x1={6} y1={y} x2={FIELD_W - 6} y2={y} stroke="#ffffff" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
          );
        })}
      </g>
    )}
  </g>
);

// ---------- 오브젝트 ----------
const Jersey = ({ player, team, scale = 1, onPointerDown, selected }) => {
  // v21: GK는 별도 색상 사용 (role === 'GK' 또는 isGK 플래그)
  const isGK = player.role === 'GK' || player.isGK === true;
  const colors = isGK
    ? { stripe1: team.gkStripe1 || '#f97316', stripe2: team.gkStripe2 || '#fed7aa', text: team.gkText || '#111827' }
    : team;
  // v19: scale은 transform으로 처리 → 전체(몸통+어깨+번호+이름) 균일하게 축소
  // 기준 크기(scale=1)는 기존과 동일
  const w = 34 * JERSEY_SCALE;
  const h = 40 * JERSEY_SCALE;
  const cx = 0;  // 로컬 좌표 기준 (transform translate로 실제 위치 이동)
  const cy = 0;
  const jerseyId = `jersey-${player.id}`;
  const shapePath = `M ${cx - w / 2} ${cy - h / 2} L ${cx + w / 2} ${cy - h / 2} L ${cx + w / 2 + 8} ${cy - h / 2 + 10} L ${cx + w / 2} ${cy - h / 2 + 14} L ${cx + w / 2} ${cy + h / 2} L ${cx - w / 2} ${cy + h / 2} L ${cx - w / 2} ${cy - h / 2 + 14} L ${cx - w / 2 - 8} ${cy - h / 2 + 10} Z`;

  return (
    // translate → scale 순서: 먼저 실제 위치로 이동한 뒤, 그 자리에서 균일 축소
    <g
      transform={`translate(${player.x}, ${player.y}) scale(${scale})`}
      style={{ cursor: 'grab', userSelect: 'none' }}
      onPointerDown={onPointerDown}
    >
      {/* 그림자: scale 바깥에서 실제 크기로 그리면 어색하므로 로컬 좌표 사용 */}
      <ellipse cx={cx} cy={cy + h / 2 + 2} rx={w / 2.2} ry={3} fill="rgba(0,0,0,0.35)" />
      <defs>
        <clipPath id={`clip-${jerseyId}`}>
          <path d={shapePath} />
        </clipPath>
      </defs>
      <path d={shapePath} fill={colors.stripe1} stroke="#000" strokeWidth="1" />
      <g clipPath={`url(#clip-${jerseyId})`}>
        {[0, 1, 2, 3, 4].map((i) => {
          const stripeW = w / 5;
          return <rect key={i} x={cx - w / 2 + i * stripeW} y={cy - h / 2} width={stripeW} height={h} fill={i % 2 === 0 ? colors.stripe1 : colors.stripe2} />;
        })}
        <rect x={cx - 6} y={cy - h / 2} width={12} height={4} fill="#000" opacity="0.4" />
      </g>
      <text x={cx} y={cy + 2} textAnchor="middle" dominantBaseline="middle" fontSize={18 * 1.2} fontWeight="900" fill={colors.text} fontFamily="'Bebas Neue', Impact, sans-serif" style={{ letterSpacing: '0.5px' }}>
        {player.number}
      </text>
      {selected && <path d={shapePath} fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeDasharray="4 3" />}
      {player.name && (
        // 이름은 scale 변환 적용 상태에서 그려지므로 실제로도 균일하게 작아짐
        <text x={cx} y={cy + h / 2 + 14} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a" stroke="#ffffff" strokeWidth="3" paintOrder="stroke" fontFamily="system-ui">
          {player.name}
        </text>
      )}
    </g>
  );
};

const SoccerBall = ({ ball, onPointerDown, selected }) => {
  const { x, y, color = '#ffffff' } = ball;
  const r = 11;
  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}>
      <ellipse cx={x} cy={y + r + 1} rx={r * 0.8} ry={2} fill="rgba(0,0,0,0.35)" />
      <circle cx={x} cy={y} r={r} fill={color} stroke="#111" strokeWidth="1" />
      <polygon
        points={Array.from({ length: 5 }).map((_, i) => {
          const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          return `${x + Math.cos(a) * 4.5},${y + Math.sin(a) * 4.5}`;
        }).join(' ')}
        fill="#111"
      />
      {Array.from({ length: 5 }).map((_, i) => {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const px = x + Math.cos(a) * 4.5;
        const py = y + Math.sin(a) * 4.5;
        const ex = x + Math.cos(a) * r;
        const ey = y + Math.sin(a) * r;
        return <line key={i} x1={px} y1={py} x2={ex} y2={ey} stroke="#111" strokeWidth="1.2" />;
      })}
      <ellipse cx={x - 3} cy={y - 4} rx={2.5} ry={1.5} fill="rgba(255,255,255,0.6)" />
      {selected && <circle cx={x} cy={y} r={r + 3} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="3 2" />}
    </g>
  );
};

const Cone = ({ cone, onPointerDown, selected }) => {
  const { x, y, color = '#f97316' } = cone;
  const w = 14;
  const h = 18;
  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}>
      <ellipse cx={x} cy={y + h / 2 + 2} rx={w / 1.3} ry={2.5} fill="rgba(0,0,0,0.35)" />
      <ellipse cx={x} cy={y + h / 2} rx={w / 1.2} ry={3} fill="#1f2937" />
      <ellipse cx={x} cy={y + h / 2 - 1} rx={w / 1.2} ry={3} fill="#374151" />
      <polygon points={`${x - w / 2},${y + h / 2} ${x + w / 2},${y + h / 2} ${x + 2},${y - h / 2} ${x - 2},${y - h / 2}`} fill={color} stroke="#000" strokeWidth="0.8" />
      <polygon points={`${x - w / 2 + 2.5},${y + h / 4} ${x + w / 2 - 2.5},${y + h / 4} ${x + w / 2 - 3.5},${y + h / 4 + 3} ${x - w / 2 + 3.5},${y + h / 4 + 3}`} fill="#ffffff" opacity="0.85" />
      <line x1={x - 3} y1={y + h / 2 - 2} x2={x - 1} y2={y - h / 2 + 2} stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
      <circle cx={x} cy={y - h / 2} r={1.2} fill="#0f172a" />
      {selected && <rect x={x - w / 2 - 3} y={y - h / 2 - 3} width={w + 6} height={h + 6} fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" rx={3} />}
    </g>
  );
};

// v8 개선 2: 허들 (낮은 훈련용 아치 허들, 방향 회전 가능)
// 높이 h = 콘과 동일(≈18), 가로 너비 w = 콘의 2배(≈28)
const Hurdle = ({ hurdle, onPointerDown, selected }) => {
  const { x, y, color = '#eab308', rotation = 0 } = hurdle;
  const w = 28;
  const h = 9;  // v17: 기존 18의 50%
  const barThick = 3.2;
  // 아치: 왼쪽 다리 → 상단 곡선 → 오른쪽 다리
  const leftX = -w / 2;
  const rightX = w / 2;
  const topY = -h / 2;
  const baseY = h / 2;
  // 베지어로 둥근 아치 표현
  const archD = `
    M ${leftX} ${baseY}
    L ${leftX} ${topY + 5}
    Q ${leftX} ${topY}, ${leftX + 5} ${topY}
    L ${rightX - 5} ${topY}
    Q ${rightX} ${topY}, ${rightX} ${topY + 5}
    L ${rightX} ${baseY}
  `;

  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown} transform={`translate(${x}, ${y}) rotate(${rotation})`}>
      {/* 그림자 (회전해도 평면에 있는 느낌) */}
      <ellipse cx={0} cy={baseY + 2} rx={w / 2 + 1} ry={2.5} fill="rgba(0,0,0,0.35)" />

      {/* 메인 아치 - 진한 외곽선 */}
      <path d={archD} fill="none" stroke="#0f172a" strokeWidth={barThick + 1.5} strokeLinecap="round" strokeLinejoin="round" />
      {/* 메인 아치 - 본체 색 */}
      <path d={archD} fill="none" stroke={color} strokeWidth={barThick} strokeLinecap="round" strokeLinejoin="round" />
      {/* 하이라이트 (상단 곡선에 살짝 밝은 부분) */}
      <path
        d={`M ${leftX + 2} ${topY + 4} Q ${leftX + 2} ${topY + 1.5}, ${leftX + 5.5} ${topY + 1.5} L ${rightX - 5.5} ${topY + 1.5} Q ${rightX - 2} ${topY + 1.5}, ${rightX - 2} ${topY + 4}`}
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* 양쪽 다리 끝 캡 (풀밭에 꽂힌 느낌) */}
      <circle cx={leftX} cy={baseY} r={1.8} fill="#0f172a" />
      <circle cx={rightX} cy={baseY} r={1.8} fill="#0f172a" />

      {/* 방향 인디케이터: 선택 시만 표시 */}
      {selected && (
        <>
          <line x1={0} y1={-h / 2 - 2} x2={0} y2={-h / 2 - 10} stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          <polygon points={`0,${-h / 2 - 13} -3,${-h / 2 - 8} 3,${-h / 2 - 8}`} fill="#fbbf24" />
        </>
      )}

      {/* 선택 박스 */}
      {selected && (
        <rect
          x={-w / 2 - 3}
          y={-h / 2 - 3}
          width={w + 6}
          height={h + 6}
          fill="none"
          stroke="#fbbf24"
          strokeWidth="1.5"
          strokeDasharray="3 2"
          rx={3}
        />
      )}
    </g>
  );
};

// v8 개선 3: 미니골대 (위에서 내려다본 시점, 방향 회전 가능)
// 2D 탑뷰 느낌: 골 프레임(직사각형) + 뒤쪽 그물(사다리꼴)
// v9 개선 1: 기존 대비 30% 증가 (w: 36→47, depth: 14→18)
const MiniGoal = ({ goal, onPointerDown, selected }) => {
  const { x, y, color = '#ffffff', rotation = 0 } = goal;
  const w = 47;
  const depth = 18;
  const postThick = 2.6;

  // 좌표 (로컬): 중앙 기준
  // 골대 앞면(오픈 방향) = +Y 아래쪽 (회전 기준 시 "앞쪽"을 향함)
  // 실제로는 "공이 들어가는 방향"을 회전각 기준으로 설정
  // rotation=0일 때 골대 입구가 아래쪽을 향함
  const halfW = w / 2;

  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown} transform={`translate(${x}, ${y}) rotate(${rotation})`}>
      {/* 그림자 */}
      <ellipse cx={0} cy={depth / 2 + 3} rx={halfW} ry={2.5} fill="rgba(0,0,0,0.35)" />

      {/* 그물 영역 (뒤쪽 사다리꼴, 반투명 흰색) */}
      <path
        d={`M ${-halfW} ${-depth / 2} L ${halfW} ${-depth / 2} L ${halfW - 2} ${depth / 2} L ${-halfW + 2} ${depth / 2} Z`}
        fill="rgba(255,255,255,0.15)"
        stroke="none"
      />

      {/* 그물 격자 (crosshatch) */}
      <g stroke="rgba(255,255,255,0.55)" strokeWidth="0.5" strokeLinecap="round">
        {/* 세로선 */}
        {[-halfW * 0.66, -halfW * 0.33, 0, halfW * 0.33, halfW * 0.66].map((nx, i) => {
          const topX = nx;
          const bottomX = nx * ((halfW - 2) / halfW);
          return <line key={`v-${i}`} x1={topX} y1={-depth / 2} x2={bottomX} y2={depth / 2} />;
        })}
        {/* 가로선 */}
        {[0.25, 0.5, 0.75].map((t, i) => {
          const ny = -depth / 2 + depth * t;
          const halfAtY = halfW - 2 * t;
          return <line key={`h-${i}`} x1={-halfAtY} y1={ny} x2={halfAtY} y2={ny} />;
        })}
      </g>

      {/* 골대 프레임 (ㄷ자 형태 — 뒤쪽 가로바 + 좌/우 기둥) */}
      {/* 뒤쪽 가로바 */}
      <line x1={-halfW} y1={-depth / 2} x2={halfW} y2={-depth / 2} stroke="#0f172a" strokeWidth={postThick + 1.2} strokeLinecap="round" />
      <line x1={-halfW} y1={-depth / 2} x2={halfW} y2={-depth / 2} stroke={color} strokeWidth={postThick} strokeLinecap="round" />

      {/* 좌/우 기둥 (앞쪽으로 나와 있음) */}
      <line x1={-halfW} y1={-depth / 2} x2={-halfW + 2} y2={depth / 2} stroke="#0f172a" strokeWidth={postThick + 1.2} strokeLinecap="round" />
      <line x1={-halfW} y1={-depth / 2} x2={-halfW + 2} y2={depth / 2} stroke={color} strokeWidth={postThick} strokeLinecap="round" />
      <line x1={halfW} y1={-depth / 2} x2={halfW - 2} y2={depth / 2} stroke="#0f172a" strokeWidth={postThick + 1.2} strokeLinecap="round" />
      <line x1={halfW} y1={-depth / 2} x2={halfW - 2} y2={depth / 2} stroke={color} strokeWidth={postThick} strokeLinecap="round" />

      {/* 앞쪽 골라인 (얇은 실선, 공이 들어가는 입구 표시) */}
      <line x1={-halfW + 2} y1={depth / 2} x2={halfW - 2} y2={depth / 2} stroke={color} strokeWidth="0.6" strokeDasharray="2 2" opacity="0.8" />

      {/* 방향 인디케이터: 선택 시만 (골대 입구 앞쪽으로 화살표) */}
      {selected && (
        <>
          <line x1={0} y1={depth / 2 + 3} x2={0} y2={depth / 2 + 11} stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          <polygon points={`0,${depth / 2 + 14} -3,${depth / 2 + 9} 3,${depth / 2 + 9}`} fill="#fbbf24" />
        </>
      )}

      {/* 선택 박스 */}
      {selected && (
        <rect
          x={-halfW - 3}
          y={-depth / 2 - 3}
          width={w + 6}
          height={depth + 6}
          fill="none"
          stroke="#fbbf24"
          strokeWidth="1.5"
          strokeDasharray="3 2"
          rx={3}
        />
      )}
    </g>
  );
};

// v38: 래더 (Agility Ladder) — 사이드 레일 + 9칸 가로 막대, 회전 가능
const Ladder = ({ ladder, onPointerDown, selected }) => {
  const { x, y, color = '#eab308', rotation = 0 } = ladder;
  const totalLen = 141;
  const width = 22;
  const rungs = 9;
  const spacing = totalLen / (rungs + 1);
  const halfL = totalLen / 2;
  const halfW = width / 2;
  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}
      transform={`translate(${x}, ${y}) rotate(${rotation})`}>
      <ellipse cx={0} cy={2} rx={halfL * 0.85} ry={3} fill="rgba(0,0,0,0.25)" />
      {[-halfW, halfW].map((wy, i) => (
        <g key={i}>
          <line x1={-halfL} y1={wy} x2={halfL} y2={wy} stroke="#1f2937" strokeWidth="5" strokeLinecap="round" />
          <line x1={-halfL} y1={wy} x2={halfL} y2={wy} stroke="#374151" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      ))}
      {Array.from({ length: rungs }, (_, i) => {
        const rx = -halfL + spacing * (i + 1);
        return (
          <g key={i}>
            <line x1={rx} y1={-halfW} x2={rx} y2={halfW} stroke="#111827" strokeWidth="4" strokeLinecap="round" />
            <line x1={rx} y1={-halfW} x2={rx} y2={halfW} stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );
      })}
      {selected && (
        <>
          <rect x={-halfL - 4} y={-halfW - 4} width={totalLen + 8} height={width + 8}
            fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="4 3" rx={3} />
          <line x1={0} y1={halfW + 4} x2={0} y2={halfW + 12} stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          <polygon points={`0,${halfW + 15} -3,${halfW + 10} 3,${halfW + 10}`} fill="#fbbf24" />
        </>
      )}
    </g>
  );
};

// v38: 폴 (Agility Pole) — 수직 막대 + 원형 받침대
const Pole = ({ pole, onPointerDown, selected }) => {
  const { x, y, color = '#eab308' } = pole;
  const poleH = 40;
  const poleW = 3;
  const baseR = 8;
  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}
      transform={`translate(${x}, ${y})`}>
      <ellipse cx={0} cy={poleH / 2 + 3} rx={baseR + 2} ry={3} fill="rgba(0,0,0,0.3)" />
      <ellipse cx={0} cy={poleH / 2} rx={baseR} ry={3.5} fill="#1f2937" />
      <ellipse cx={0} cy={poleH / 2} rx={baseR - 1} ry={2.5} fill="#374151" />
      <line x1={0} y1={poleH / 2} x2={0} y2={-poleH / 2} stroke="#1f2937" strokeWidth={poleW + 1.5} strokeLinecap="round" />
      <line x1={0} y1={poleH / 2} x2={0} y2={-poleH / 2} stroke={color} strokeWidth={poleW} strokeLinecap="round" />
      <line x1={0} y1={0} x2={0} y2={4} stroke="#111827" strokeWidth={poleW + 1} strokeLinecap="round" />
      <circle cx={0} cy={-poleH / 2} r={poleW / 2 + 0.5} fill={color} />
      {selected && (
        <circle cx={0} cy={0} r={baseR + 5} fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" />
      )}
    </g>
  );
};

// ---------- 주석 렌더 ----------
const ResizeHandle = ({ cx, cy, onPointerDown, cursor = 'nwse-resize' }) => (
  <g onPointerDown={onPointerDown} style={{ cursor }}>
    <circle cx={cx} cy={cy} r={10} fill="transparent" />
    <circle cx={cx} cy={cy} r={5} fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
    <circle cx={cx} cy={cy} r={2} fill="#0f172a" />
  </g>
);

const ZoneRect = ({ ann, onPointerDown, selected, onHandlePointerDown }) => {
  const { x, y, w, h, stroke, fill, opacity = 0.25 } = ann;
  return (
    <g>
      <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}>
        <rect x={x} y={y} width={w} height={h} fill={fill} opacity={opacity} />
        <rect x={x} y={y} width={w} height={h} fill="none" stroke={stroke} strokeWidth="2.5" strokeDasharray="6 4" />
      </g>
      {selected && (
        <>
          <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" pointerEvents="none" />
          <ResizeHandle cx={x}     cy={y}     cursor="nwse-resize" onPointerDown={(e) => onHandlePointerDown(e, 'nw')} />
          <ResizeHandle cx={x + w} cy={y}     cursor="nesw-resize" onPointerDown={(e) => onHandlePointerDown(e, 'ne')} />
          <ResizeHandle cx={x}     cy={y + h} cursor="nesw-resize" onPointerDown={(e) => onHandlePointerDown(e, 'sw')} />
          <ResizeHandle cx={x + w} cy={y + h} cursor="nwse-resize" onPointerDown={(e) => onHandlePointerDown(e, 'se')} />
        </>
      )}
    </g>
  );
};

const ZoneEllipse = ({ ann, onPointerDown, selected, onHandlePointerDown }) => {
  const { x, y, w, h, stroke, fill, opacity = 0.25 } = ann;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = Math.abs(w / 2);
  const ry = Math.abs(h / 2);
  return (
    <g>
      <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} opacity={opacity} />
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={stroke} strokeWidth="2.5" strokeDasharray="6 4" />
      </g>
      {selected && (
        <>
          <ellipse cx={cx} cy={cy} rx={rx + 3} ry={ry + 3} fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" pointerEvents="none" />
          <ResizeHandle cx={cx}      cy={y}     cursor="ns-resize" onPointerDown={(e) => onHandlePointerDown(e, 'n')} />
          <ResizeHandle cx={x + w}   cy={cy}    cursor="ew-resize" onPointerDown={(e) => onHandlePointerDown(e, 'e')} />
          <ResizeHandle cx={cx}      cy={y + h} cursor="ns-resize" onPointerDown={(e) => onHandlePointerDown(e, 's')} />
          <ResizeHandle cx={x}       cy={cy}    cursor="ew-resize" onPointerDown={(e) => onHandlePointerDown(e, 'w')} />
        </>
      )}
    </g>
  );
};

const PenPath = ({ ann, onPointerDown, selected }) => {
  const { points, stroke, strokeWidth = 3 } = ann;
  if (!points || points.length < 2) return null;
  const d = points.reduce((acc, p, i) => acc + (i === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`), '');
  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}>
      {selected && <path d={d} fill="none" stroke="#fbbf24" strokeWidth={strokeWidth + 4} strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />}
      <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

const TextLabel = ({ ann, onPointerDown, selected }) => {
  const { x, y, text, color = '#0f172a', size = 10 } = ann;
  const estW = Math.max(20, text.length * size * 0.6);
  const estH = size * 1.3;
  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}>
      <rect x={x - estW / 2} y={y - estH / 2} width={estW} height={estH} fill="transparent" />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={size}
        fontWeight="800"
        fill={color}
        stroke="#ffffff"
        strokeWidth={Math.max(1.5, size * 0.18)}
        paintOrder="stroke"
        strokeLinejoin="round"
        fontFamily="system-ui"
      >
        {text}
      </text>
      {selected && (
        <rect x={x - estW / 2 - 3} y={y - estH / 2 - 3} width={estW + 6} height={estH + 6} rx={4} fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" pointerEvents="none" />
      )}
    </g>
  );
};

// v29: 화살표 주석 컴포넌트
const ArrowAnnotation = ({ ann, onPointerDown, selected }) => {
  const { x, y, x2, y2, stroke = '#fbbf24', strokeWidth = 3 } = ann;
  const dx = x2 - x, dy = y2 - y;
  const len = Math.hypot(dx, dy);
  if (len < 4) return null;
  const arrowId = `arrowhead-${ann.id}`;
  return (
    <g style={{ cursor: 'grab' }} onPointerDown={onPointerDown}>
      <defs>
        <marker id={arrowId} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" fill={stroke} />
        </marker>
      </defs>
      {/* 히트 영역 */}
      <line x1={x} y1={y} x2={x2} y2={y2} stroke="transparent" strokeWidth={16} />
      {/* 화살표 선 */}
      <line x1={x} y1={y} x2={x2} y2={y2} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" markerEnd={`url(#${arrowId})`} />
      {/* 선택 시 양 끝 핸들 표시 */}
      {selected && (
        <g pointerEvents="none">
          <circle cx={x} cy={y} r={5} fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="2 2" />
          <circle cx={x2} cy={y2} r={5} fill="none" stroke="#fbbf24" strokeWidth="1.5" />
        </g>
      )}
    </g>
  );
};
const FormationModal = ({ formationKey, teams, onConfirm, onCancel }) => {
  const [teamKey, setTeamKey] = useState('A');
  const [side, setSide] = useState('left');
  const formation = FORMATIONS[formationKey];

  const SIDE_OPTIONS = [
    {
      key: 'left',
      label: '← 왼쪽 배치',
      sub: '(하프라인까지 · 오른쪽 공격)',
      icon: '⬛⬜',
    },
    {
      key: 'right',
      label: '오른쪽 배치 →',
      sub: '(하프라인까지 · 왼쪽 공격)',
      icon: '⬜⬛',
    },
    {
      key: 'left-full',
      label: '← 전체 배치',
      sub: '(필드 전체 · 오른쪽 공격)',
      icon: '🟩',
    },
    {
      key: 'right-full',
      label: '전체 배치 →',
      sub: '(필드 전체 · 왼쪽 공격)',
      icon: '🟩',
    },
  ];

  return (
    <div style={modalStyles.backdrop} onPointerDown={onCancel}>
      <div style={modalStyles.modal} onPointerDown={(e) => e.stopPropagation()}>
        <div style={modalStyles.header}>
          <div>
            <div style={modalStyles.title}>{formation.label}</div>
            <div style={modalStyles.subtitle}>{formation.desc}</div>
          </div>
          <button style={modalStyles.closeBtn} onClick={onCancel}>
            <X size={16} />
          </button>
        </div>

        <div style={modalStyles.body}>
          <div style={modalStyles.notice}>
            ℹ 현재 컷부터 <strong>선택한 팀의 기존 선수만 새 11명으로 교체</strong>됩니다. (다른 팀 선수는 유지)
          </div>

          <div style={modalStyles.fieldLabel}>팀 선택</div>
          <div style={modalStyles.teamGrid}>
            {TEAM_KEYS.map((k) => (
              <button
                key={k}
                onClick={() => setTeamKey(k)}
                style={{
                  ...modalStyles.teamBtn,
                  background: teamKey === k ? teams[k].stripe1 : 'rgba(30,41,59,0.6)',
                  color: teamKey === k ? teams[k].text : '#cbd5e1',
                  borderColor: teams[k].stripe1,
                  boxShadow: teamKey === k ? `0 4px 14px ${teams[k].stripe1}66` : 'none',
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 900 }}>팀 {k}</div>
              </button>
            ))}
          </div>

          <div style={modalStyles.fieldLabel}>공격 방향 / 배치 범위</div>
          {/* 2×2 그리드로 4가지 옵션 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
            {SIDE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setSide(opt.key)}
                style={{
                  ...modalStyles.sideBtn,
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 2,
                  padding: '10px 12px',
                  ...(side === opt.key ? modalStyles.sideBtnActive : {}),
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 12 }}>{opt.label}</div>
                <div style={{ fontSize: 10, opacity: 0.75, fontWeight: 500 }}>{opt.sub}</div>
              </button>
            ))}
          </div>

          <div style={modalStyles.fieldLabel}>미리보기</div>
          <FormationPreview
            formation={formation}
            team={teams[teamKey]}
            side={side}
          />
        </div>

        <div style={modalStyles.footer}>
          <button style={modalStyles.cancelBtn} onClick={onCancel}>취소</button>
          <button
            style={{ ...modalStyles.applyBtn, background: teams[teamKey].stripe1, color: teams[teamKey].text }}
            onClick={() => onConfirm(teamKey, side)}
          >
            <Users size={14} /> 11명 배치
          </button>
        </div>
      </div>
    </div>
  );
};

const FormationPreview = ({ formation, team, side }) => {
  const previewW = 280;
  const previewH = 180;

  const getXY = (pos) => {
    let localX, localY;
    if (side === 'left') {
      localX = pos.x * (previewW / 2);
      localY = pos.y * previewH;
    } else if (side === 'right') {
      localX = previewW - pos.x * (previewW / 2);
      localY = pos.y * previewH;
    } else if (side === 'left-full') {
      localX = pos.x * previewW;
      localY = pos.y * previewH;
    } else {
      // right-full
      localX = previewW - pos.x * previewW;
      localY = pos.y * previewH;
    }
    return { x: localX, y: localY };
  };

  return (
    <svg width={previewW} height={previewH} style={{ background: '#2f8f4e', borderRadius: 8, display: 'block' }}>
      <rect x={2} y={2} width={previewW - 4} height={previewH - 4} fill="none" stroke="#fff" strokeWidth="1" opacity="0.6" />
      {/* 하프라인: 전체배치 모드면 점선으로 참고용 표시 */}
      <line
        x1={previewW / 2} y1={2} x2={previewW / 2} y2={previewH - 2}
        stroke="#fff" strokeWidth="1" opacity="0.6"
        strokeDasharray={side === 'left-full' || side === 'right-full' ? '4 3' : 'none'}
      />
      <circle cx={previewW / 2} cy={previewH / 2} r={18} fill="none" stroke="#fff" strokeWidth="1" opacity="0.6" />
      {/* 전체 배치 모드 안내 */}
      {(side === 'left-full' || side === 'right-full') && (
        <text x={previewW / 2} y={previewH - 6} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.7)" fontWeight="600">
          ─ ─ 하프라인 (참고용)
        </text>
      )}
      {formation.positions.map((pos, i) => {
        const { x, y } = getXY(pos);
        const isGK = i === 0; // 첫 번째 = GK
        const fillColor = isGK ? (team.gkStripe1 || '#f97316') : team.stripe1;
        const strokeColor = isGK ? (team.gkStripe2 || '#fed7aa') : team.stripe2;
        const textColor = isGK ? (team.gkText || '#111827') : team.text;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={9} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
            <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="middle" fontSize="8" fontWeight="900" fill={textColor}>
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

// ---------- 메인 ----------

export default function SoccerTacticsApp() {
  // v11: 상단 탭
  const [activeTab, setActiveTab] = useState('tactics'); // 'tactics' | 'squad' | 'training' | 'analysis'

  // v11: 팀 기본 정보 (FM 감성)
  const [teamInfo, setTeamInfo] = useState({
    name: 'FC 오늘도축구',
    season: '2026 시즌',
  });

  // v12: 능력치 항목 정의 (팀 공통, 코치가 편집 가능)
  const [attributeDefs, setAttributeDefs] = useState(DEFAULT_ATTRIBUTES);

  // v14: 라이브러리 (저장된 전술 카드)
  const [libraryTactics, setLibraryTactics] = useState([]);
  // v31: 훈련 드릴 라이브러리
  const [libraryDrills, setLibraryDrills] = useState([]);
  // v33: 피지컬 테스트 state
  // physicalTests: 테스트 항목 목록 (기본 5개 + 커스텀)
  // physicalRecords: { [testId]: { [sessionId]: rows[] } }
  const [physicalTests, setPhysicalTests] = useState(DEFAULT_PHYSICAL_TESTS);
  const [physicalRecords, setPhysicalRecords] = useState({});
  // v36: 테스트별 보드 데이터 자동 저장 { [testId]: { cuts, currentCut } }
  const [physicalBoardData, setPhysicalBoardData] = useState({});
  const [saveTacticModal, setSaveTacticModal] = useState(false);
  // v17: 보드판 전체 삭제 확인 모달
  const [clearBoardConfirm, setClearBoardConfirm] = useState(false);

  // v15: 훈련 탭 전용 state (전술과 독립적)
  const [squad, setSquad] = useState([]);
  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const [bgColor, setBgColor] = useState('#2f8f4e');
  const [bgMode, setBgMode] = useState('default');
  const [defaultBallColor, setDefaultBallColor] = useState('#ffffff');
  const [defaultConeColor, setDefaultConeColor] = useState('#f97316');
  const [defaultHurdleColor, setDefaultHurdleColor] = useState('#eab308');
  const [defaultGoalColor, setDefaultGoalColor] = useState('#ffffff');
  // v38: 래더/폴 기본 색상
  const [defaultLadderColor, setDefaultLadderColor] = useState('#eab308');
  const [defaultPoleColor, setDefaultPoleColor] = useState('#eab308');
  const [playerScale, setPlayerScale] = useState(1.0);
  const [viewMode, setViewMode] = useState('2d');
  const [cuts, setCuts] = useState(() => [createEmptyCut()]);
  const [currentCut, setCurrentCut] = useState(0);

  // v31: 전술/훈련 통합 — activeCuts = cuts, 훈련 전용 state 제거
  const activeCuts = cuts;
  const setActiveCuts = setCuts;
  const activeCurrentCut = currentCut;
  const setActiveCurrentCut = setCurrentCut;
  const [selected, setSelected] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef(null);
  const [tool, setTool] = useState('select');
  const [annColor, setAnnColor] = useState('#fbbf24');
  const [drawing, setDrawing] = useState(null);
  const [textEditor, setTextEditor] = useState(null);
  const svgRef = useRef(null);

  const [history, setHistory] = useState([]);
  const skipHistoryRef = useRef(false);

  // v6 개선 1: 경로 표시 토글 세트. key = `${type}:${id}` (e.g. 'player:abc123')
  // 이 세트에 들어있는 오브젝트만 흰색 점선 경로와 노란 화살표가 표시됨
  const [pathVisible, setPathVisible] = useState(new Set());
  const togglePathVisible = useCallback((type, id) => {
    setPathVisible((prev) => {
      const key = `${type}:${id}`;
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  // 포메이션 모달 상태
  const [formationModal, setFormationModal] = useState(null);

  // v10: 저장/불러오기
  const fileInputRef = useRef(null);
  const [loadConfirm, setLoadConfirm] = useState(null); // { name, data } or null
  const [toast, setToast] = useState(null); // { type, message }

  // 토스트 자동 사라짐
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]); // 'key' or null

  const pushHistory = useCallback((snapshot) => {
    setHistory((h) => {
      const next = [...h, snapshot];
      if (next.length > HISTORY_LIMIT) next.shift();
      return next;
    });
  }, []);

  const getSnapshot = useCallback(() => ({
    cuts: JSON.parse(JSON.stringify(activeCuts)),
    currentCut: activeCurrentCut,
    teams: JSON.parse(JSON.stringify(teams)),
    bgColor,
    bgMode,
    selected,
  }), [activeCuts, activeCurrentCut, teams, bgColor, bgMode, selected]);

  const withHistory = useCallback((fn) => {
    if (skipHistoryRef.current) { fn(); return; }
    pushHistory(getSnapshot());
    fn();
  }, [pushHistory, getSnapshot]);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      skipHistoryRef.current = true;
      setActiveCuts(prev.cuts);
      setActiveCurrentCut(prev.currentCut);
      setTeams(prev.teams);
      setBgColor(prev.bgColor);
      if (prev.bgMode !== undefined) setBgMode(prev.bgMode);
      setSelected(prev.selected);
      setPlaying(false);
      setDrawing(null);
      setTextEditor(null);
      setTimeout(() => { skipHistoryRef.current = false; }, 0);
      return h.slice(0, -1);
    });
  }, [setActiveCuts, setActiveCurrentCut]);

  // ---------- v10: 저장 (다운로드) ----------
  const handleSave = useCallback(() => {
    const payload = {
      app: 'TacticsPro',
      version: FILE_FORMAT_VERSION,
      savedAt: new Date().toISOString(),
      state: {
        cuts,
        teams,
        bgColor,
        bgMode,
        defaultBallColor,
        defaultConeColor,
        defaultHurdleColor,
        defaultGoalColor,
        // v11 추가
        teamInfo,
        squad,
        // v12 추가
        attributeDefs,
        // v14 추가
        libraryTactics,
        // v31: libraryDrills도 유지 (기존 저장 파일 호환)
        libraryDrills: [],
        // v18 추가: 선수 크기
        playerScale,
      },
    };
    try {
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
      const filename = `tactics_${stamp}.json`;
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setToast({ type: 'success', message: `저장 완료: ${filename}` });
    } catch (err) {
      setToast({ type: 'error', message: `저장 실패: ${err.message}` });
    }
  }, [cuts, teams, bgColor, bgMode, defaultBallColor, defaultConeColor, defaultHurdleColor, defaultGoalColor, teamInfo, squad, attributeDefs, libraryTactics, playerScale]);

  // ---------- v10: 불러오기 (파일 선택) ----------
  const handleLoadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((evt) => {
    const file = evt.target.files?.[0];
    // 같은 파일 재선택 허용하려면 value 초기화
    evt.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const parsed = JSON.parse(text);
        // 형식 검증
        if (!parsed || parsed.app !== 'TacticsPro' || !parsed.state || !Array.isArray(parsed.state.cuts)) {
          throw new Error('파일 형식이 올바르지 않습니다');
        }
        if (parsed.version > FILE_FORMAT_VERSION) {
          throw new Error('이 파일은 더 최신 버전에서 저장된 파일입니다');
        }
        // 확인 다이얼로그 오픈
        setLoadConfirm({ name: file.name, data: parsed });
      } catch (err) {
        setToast({ type: 'error', message: `불러오기 실패: ${err.message}` });
      }
    };
    reader.onerror = () => {
      setToast({ type: 'error', message: '파일 읽기 실패' });
    };
    reader.readAsText(file);
  }, []);

  const applyLoadedData = useCallback(() => {
    if (!loadConfirm) return;
    const { data, name } = loadConfirm;
    try {
      const s = data.state;
      // 컷 구조 정규화 (예전 버전 파일 대비 기본 필드 보장)
      const normalizedCuts = s.cuts.map((c) => ({
        players: c.players || {},
        balls: c.balls || {},
        cones: c.cones || {},
        hurdles: c.hurdles || {},
        goals: c.goals || {},
        annotations: c.annotations || {},
      }));
      // 히스토리에 현재 상태 push (덮어쓰기 전 백업)
      pushHistory(getSnapshot());
      skipHistoryRef.current = true;
      setCuts(normalizedCuts);   // 전술 불러오기는 항상 전술 state로
      setCurrentCut(0);
      setActiveTab('tactics');   // 불러온 후 전술 탭으로 자동 전환
      if (s.teams) setTeams(s.teams);
      if (s.bgColor) setBgColor(s.bgColor);
      if (s.bgMode) setBgMode(s.bgMode);
      if (s.defaultBallColor) setDefaultBallColor(s.defaultBallColor);
      if (s.defaultConeColor) setDefaultConeColor(s.defaultConeColor);
      if (s.defaultHurdleColor) setDefaultHurdleColor(s.defaultHurdleColor);
      if (s.defaultGoalColor) setDefaultGoalColor(s.defaultGoalColor);
      // v11: 스쿼드/팀 정보 복원
      if (s.teamInfo) setTeamInfo(s.teamInfo);
      if (Array.isArray(s.squad)) setSquad(s.squad);
      // v12: 능력치 정의 복원 (없으면 기본값)
      if (Array.isArray(s.attributeDefs) && s.attributeDefs.length > 0) {
        setAttributeDefs(s.attributeDefs);
      }
      // v14: 라이브러리 복원
      if (Array.isArray(s.libraryTactics)) setLibraryTactics(s.libraryTactics);
      // v15: 훈련 데이터 복원
      // v18: 선수 크기 복원
      if (typeof s.playerScale === 'number') setPlayerScale(s.playerScale);
      setSelected(null);
      setPlaying(false);
      setDrawing(null);
      setTextEditor(null);
      setPathVisible(new Set());
      setTimeout(() => { skipHistoryRef.current = false; }, 0);
      setLoadConfirm(null);
      setToast({ type: 'success', message: `불러오기 완료: ${name}` });
    } catch (err) {
      setLoadConfirm(null);
      setToast({ type: 'error', message: `적용 실패: ${err.message}` });
    }
  }, [loadConfirm, pushHistory, getSnapshot]);

  // v31: 현재 보드를 라이브러리에 저장 (전술 or 드릴은 meta.type으로 구분)
  const saveTacticToLibrary = useCallback((meta) => {
    const id = Math.random().toString(36).slice(2, 12);
    const isDrill = meta.type === 'drill';
    const entry = {
      id,
      type: isDrill ? 'drill' : 'tactic',
      name: meta.name || '제목 없음',
      category: meta.category || 'other',
      savedAt: new Date().toISOString(),
      snapshot: {
        cuts: JSON.parse(JSON.stringify(activeCuts)),
        teams: JSON.parse(JSON.stringify(teams)),
        bgColor,
        bgMode,
        defaultBallColor,
        defaultConeColor,
        defaultHurdleColor,
        defaultGoalColor,
      },
    };
    if (isDrill) {
      // 같은 이름 기존 항목 제거 후 저장 (덮어쓰기)
      setLibraryDrills((prev) => [entry, ...prev.filter((e) => e.name.trim() !== entry.name.trim())]);
      setToast({ type: 'success', message: `훈련 드릴 저장: ${entry.name}` });
    } else {
      setLibraryTactics((prev) => [entry, ...prev.filter((e) => e.name.trim() !== entry.name.trim())]);
      setToast({ type: 'success', message: `라이브러리에 저장: ${entry.name}` });
    }
  }, [activeCuts, teams, bgColor, bgMode, defaultBallColor, defaultConeColor, defaultHurdleColor, defaultGoalColor]);

  // v14: 라이브러리에서 전술 불러오기 (현재 작업 덮어씀)
  const loadTacticFromLibrary = useCallback((entry) => {
    pushHistory(getSnapshot());
    skipHistoryRef.current = true;
    const s = entry.snapshot;
    const normalizedCuts = s.cuts.map((c) => ({
      players: c.players || {},
      balls: c.balls || {},
      cones: c.cones || {},
      hurdles: c.hurdles || {},
      goals: c.goals || {},
      annotations: c.annotations || {},
    }));
    setCuts(normalizedCuts);
    setCurrentCut(0);
    if (s.teams) setTeams(s.teams);
    if (s.bgColor) setBgColor(s.bgColor);
    if (s.bgMode) setBgMode(s.bgMode);
    if (s.defaultBallColor) setDefaultBallColor(s.defaultBallColor);
    if (s.defaultConeColor) setDefaultConeColor(s.defaultConeColor);
    if (s.defaultHurdleColor) setDefaultHurdleColor(s.defaultHurdleColor);
    if (s.defaultGoalColor) setDefaultGoalColor(s.defaultGoalColor);
    setSelected(null);
    setPlaying(false);
    setDrawing(null);
    setTextEditor(null);
    setPathVisible(new Set());
    setTimeout(() => { skipHistoryRef.current = false; }, 0);
    setActiveTab('tactics');
    setToast({ type: 'success', message: `불러옴: ${entry.name}` });
  }, [pushHistory, getSnapshot]);

  const deleteTacticFromLibrary = useCallback((id) => {
    setLibraryTactics((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const renameTacticInLibrary = useCallback((id, newName, newCategory) => {
    setLibraryTactics((prev) => prev.map((e) => (
      e.id === id ? { ...e, name: newName, category: newCategory ?? e.category } : e
    )));
  }, []);

  const getSVGPoint = useCallback((evt) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }, []);

  const displayCut = playing ? Math.floor(progress) : activeCurrentCut;

  const allPlayerIds = React.useMemo(() => {
    const s = new Set();
    activeCuts.forEach((c) => Object.keys(c.players).forEach((id) => s.add(id)));
    return [...s];
  }, [activeCuts]);
  const allBallIds = React.useMemo(() => {
    const s = new Set();
    activeCuts.forEach((c) => Object.keys(c.balls).forEach((id) => s.add(id)));
    return [...s];
  }, [activeCuts]);
  const allConeIds = React.useMemo(() => {
    const s = new Set();
    activeCuts.forEach((c) => Object.keys(c.cones).forEach((id) => s.add(id)));
    return [...s];
  }, [activeCuts]);
  const allHurdleIds = React.useMemo(() => {
    const s = new Set();
    activeCuts.forEach((c) => Object.keys(c.hurdles || {}).forEach((id) => s.add(id)));
    return [...s];
  }, [activeCuts]);
  const allGoalIds = React.useMemo(() => {
    const s = new Set();
    activeCuts.forEach((c) => Object.keys(c.goals || {}).forEach((id) => s.add(id)));
    return [...s];
  }, [activeCuts]);
  const allAnnIds = React.useMemo(() => {
    const s = new Set();
    activeCuts.forEach((c) => Object.keys(c.annotations || {}).forEach((id) => s.add(id)));
    return [...s];
  }, [activeCuts]);

  const getInterpolatedPos = (a, b, t) => {
    if (!a && !b) return null;
    if (!a) return b;
    if (!b) return a;
    return { ...a, x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
  };

  // 개선 1: 오브젝트가 "현재 컷에 존재하지 않으면" 표시하지 않음
  const getPlayerDisplay = (id) => {
    if (!playing) return activeCuts[activeCurrentCut].players[id];
    const i = Math.floor(progress);
    const frac = progress - i;
    const a = activeCuts[i]?.players[id];
    const b = activeCuts[i + 1]?.players[id];
    if (!a) return null;
    if (!b) return a;
    return getInterpolatedPos(a, b, easeInOut(frac));
  };
  const getBallDisplay = (id) => {
    if (!playing) return activeCuts[activeCurrentCut].balls[id];
    const i = Math.floor(progress);
    const frac = progress - i;
    const a = activeCuts[i]?.balls[id];
    const b = activeCuts[i + 1]?.balls[id];
    if (!a) return null;
    if (!b) return a;
    return getInterpolatedPos(a, b, easeInOut(frac));
  };
  const getConeDisplay = (id) => {
    if (!playing) return activeCuts[activeCurrentCut].cones[id];
    const i = Math.floor(progress);
    const frac = progress - i;
    const a = activeCuts[i]?.cones[id];
    const b = activeCuts[i + 1]?.cones[id];
    if (!a) return null;
    if (!b) return a;
    return getInterpolatedPos(a, b, easeInOut(frac));
  };

  const lerpAngle = (a, b, t) => {
    let diff = ((b - a) % 360 + 540) % 360 - 180;
    return a + diff * t;
  };
  const getHurdleDisplay = (id) => {
    if (!playing) return activeCuts[activeCurrentCut].hurdles?.[id];
    const i = Math.floor(progress);
    const frac = progress - i;
    const a = activeCuts[i]?.hurdles?.[id];
    const b = activeCuts[i + 1]?.hurdles?.[id];
    if (!a) return null;
    if (!b) return a;
    const t = easeInOut(frac);
    return { ...a, x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), rotation: lerpAngle(a.rotation || 0, b.rotation || 0, t) };
  };
  const getGoalDisplay = (id) => {
    if (!playing) return activeCuts[activeCurrentCut].goals?.[id];
    const i = Math.floor(progress);
    const frac = progress - i;
    const a = activeCuts[i]?.goals?.[id];
    const b = activeCuts[i + 1]?.goals?.[id];
    if (!a) return null;
    if (!b) return a;
    const t = easeInOut(frac);
    return { ...a, x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), rotation: lerpAngle(a.rotation || 0, b.rotation || 0, t) };
  };

  const getAnnDisplay = (id) => {
    if (!playing) return activeCuts[activeCurrentCut].annotations?.[id];
    const i = Math.floor(progress);
    const frac = progress - i;
    const a = activeCuts[i]?.annotations?.[id];
    const b = activeCuts[i + 1]?.annotations?.[id];
    if (!a && !b) return null;
    if (!a) return null;
    if (!b) return a;
    if (a.kind !== b.kind) return a;
    const t = easeInOut(frac);
    if (a.kind === 'rect' || a.kind === 'ellipse') {
      return { ...a, x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) };
    }
    if (a.kind === 'text') return { ...a, x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
    if (a.kind === 'pen') {
      if (a.points.length === b.points.length) {
        return { ...a, points: a.points.map((p, idx) => ({ x: lerp(p.x, b.points[idx].x, t), y: lerp(p.y, b.points[idx].y, t) })) };
      }
      return a;
    }
    return a;
  };

  // 컷 관리
  const addCut = () => {
    if (activeCuts.length >= MAX_CUTS) return;
    withHistory(() => {
      const copy = JSON.parse(JSON.stringify(activeCuts[activeCurrentCut]));
      const next = [...activeCuts];
      next.splice(activeCurrentCut + 1, 0, copy);
      setActiveCuts(next);
      setActiveCurrentCut(activeCurrentCut + 1);
    });
  };
  const removeCut = (idx) => {
    if (activeCuts.length <= 1) return;
    withHistory(() => {
      const next = activeCuts.filter((_, i) => i !== idx);
      setActiveCuts(next);
      setActiveCurrentCut(Math.min(activeCurrentCut, next.length - 1));
    });
  };
  const duplicateCut = (idx) => {
    if (activeCuts.length >= MAX_CUTS) return;
    withHistory(() => {
      const copy = JSON.parse(JSON.stringify(activeCuts[idx]));
      const next = [...activeCuts];
      next.splice(idx + 1, 0, copy);
      setActiveCuts(next);
      setActiveCurrentCut(idx + 1);
    });
  };

  const addPlayer = (teamKey) => {
    withHistory(() => {
      const id = uid();
      const countForTeam = Object.values(activeCuts[activeCurrentCut].players).filter((p) => p.team === teamKey).length;
      const number = countForTeam + 1;
      const baseX = 60 + TEAM_KEYS.indexOf(teamKey) * 20;
      const baseY = 60 + countForTeam * 45;
      const newPlayer = {
        id, team: teamKey, number: String(number), name: '',
        x: clamp(baseX, 30, FIELD_W - 30),
        y: clamp(baseY, 30, FIELD_H - 30),
      };
      setActiveCuts(activeCuts.map((c, idx) => {
        if (idx < activeCurrentCut) return c;
        return { ...c, players: { ...c.players, [id]: { ...newPlayer } } };
      }));
      setSelected({ type: 'player', id });
    });
  };
  const addBall = () => {
    withHistory(() => {
      const id = uid();
      const b = { id, x: FIELD_W / 2, y: FIELD_H / 2, color: defaultBallColor };
      setActiveCuts(activeCuts.map((c, idx) => {
        if (idx < activeCurrentCut) return c;
        return { ...c, balls: { ...c.balls, [id]: { ...b } } };
      }));
      setSelected({ type: 'ball', id });
    });
  };
  const addCone = () => {
    withHistory(() => {
      const id = uid();
      const c = { id, x: FIELD_W / 2 + 30, y: FIELD_H / 2 - 30, color: defaultConeColor };
      setActiveCuts(activeCuts.map((cut, idx) => {
        if (idx < activeCurrentCut) return cut;
        return { ...cut, cones: { ...cut.cones, [id]: { ...c } } };
      }));
      setSelected({ type: 'cone', id });
    });
  };
  const addHurdle = () => {
    withHistory(() => {
      const id = uid();
      const h = { id, x: FIELD_W / 2 - 40, y: FIELD_H / 2, color: defaultHurdleColor, rotation: 0 };
      setActiveCuts(activeCuts.map((cut, idx) => {
        if (idx < activeCurrentCut) return cut;
        return { ...cut, hurdles: { ...(cut.hurdles || {}), [id]: { ...h } } };
      }));
      setSelected({ type: 'hurdle', id });
    });
  };
  const addGoal = () => {
    withHistory(() => {
      const id = uid();
      const g = { id, x: FIELD_W / 2, y: FIELD_H / 2 + 40, color: defaultGoalColor, rotation: 0 };
      setActiveCuts(activeCuts.map((cut, idx) => {
        if (idx < activeCurrentCut) return cut;
        return { ...cut, goals: { ...(cut.goals || {}), [id]: { ...g } } };
      }));
      setSelected({ type: 'goal', id });
    });
  };
  // v38: 래더 추가
  const addLadder = () => {
    withHistory(() => {
      const id = uid();
      const l = { id, x: FIELD_W / 2, y: FIELD_H / 2 + 40, color: defaultLadderColor, rotation: 0 };
      setActiveCuts(activeCuts.map((cut, idx) => {
        if (idx < activeCurrentCut) return cut;
        return { ...cut, ladders: { ...(cut.ladders || {}), [id]: { ...l } } };
      }));
      setSelected({ type: 'ladder', id });
    });
  };
  // v38: 폴 추가
  const addPole = () => {
    withHistory(() => {
      const id = uid();
      const p = { id, x: FIELD_W / 2, y: FIELD_H / 2, color: defaultPoleColor };
      setActiveCuts(activeCuts.map((cut, idx) => {
        if (idx < activeCurrentCut) return cut;
        return { ...cut, poles: { ...(cut.poles || {}), [id]: { ...p } } };
      }));
      setSelected({ type: 'pole', id });
    });
  };

  // 개선 2: 포메이션 적용 — 현재 컷부터 선택한 팀의 선수만 교체
  // (다른 팀 선수들은 그대로 유지 → 좌/우 양팀 배치 가능)
  const applyFormation = (formationKey, teamKey, side) => {
    withHistory(() => {
      const formation = FORMATIONS[formationKey];
      const idsToRemove = Object.entries(activeCuts[activeCurrentCut].players || {})
        .filter(([, p]) => p.team === teamKey)
        .map(([id]) => id);

      const newPlayers = formation.positions.map((pos, idx) => {
        let localX, localY;
        if (side === 'left') {
          // 기존: 왼쪽 절반에만 (0 ~ FIELD_W/2)
          localX = pos.x * (FIELD_W / 2);
          localY = pos.y * FIELD_H;
        } else if (side === 'right') {
          // 기존: 오른쪽 절반에만 (FIELD_W ~ FIELD_W/2)
          localX = FIELD_W - pos.x * (FIELD_W / 2);
          localY = pos.y * FIELD_H;
        } else if (side === 'left-full') {
          // v20 신규: 필드 전체 사용, 왼쪽→오른쪽 공격 (GK가 왼쪽 골대)
          localX = pos.x * FIELD_W;
          localY = pos.y * FIELD_H;
        } else if (side === 'right-full') {
          // v20 신규: 필드 전체 사용, 오른쪽→왼쪽 공격 (GK가 오른쪽 골대)
          localX = FIELD_W - pos.x * FIELD_W;
          localY = pos.y * FIELD_H;
        }
        return {
          id: uid(),
          team: teamKey,
          number: String(idx + 1),
          name: '',
          x: clamp(localX, 20, FIELD_W - 20),
          y: clamp(localY, 20, FIELD_H - 20),
          // v29: left/left-full 배치 시 좌우 역할명 flip (LB↔RB, LW↔RW 등)
          role: (side === 'left' || side === 'left-full') ? flipRole(pos.role) : pos.role,
        };
      });

      setActiveCuts((prev) =>
        prev.map((cut, idx) => {
          if (idx < activeCurrentCut) return cut;
          const filteredPlayers = { ...cut.players };
          idsToRemove.forEach((rid) => delete filteredPlayers[rid]);
          newPlayers.forEach((np) => { filteredPlayers[np.id] = { ...np }; });
          return { ...cut, players: filteredPlayers };
        })
      );
      setSelected(null);
    });
    setFormationModal(null);
  };

  const deleteSelected = useCallback(() => {
    if (!selected) return;
    withHistory(() => {
      const { type, id } = selected;
      if (type === 'annotation') {
        setActiveCuts((prev) =>
          prev.map((cut, idx) => {
            if (idx < activeCurrentCut) return cut;
            const { [id]: _, ...rest } = cut.annotations || {};
            return { ...cut, annotations: rest };
          })
        );
      } else {
        const key =
          type === 'player' ? 'players' :
          type === 'ball' ? 'balls' :
          type === 'cone' ? 'cones' :
          type === 'hurdle' ? 'hurdles' :
          type === 'goal' ? 'goals' : null;
        if (!key) { setSelected(null); return; }
        setActiveCuts((prev) =>
          prev.map((cut, idx) => {
            if (idx < activeCurrentCut) return cut;
            const { [id]: _, ...rest } = cut[key] || {};
            return { ...cut, [key]: rest };
          })
        );
      }
      setSelected(null);
    });
  }, [selected, activeCurrentCut, withHistory, setActiveCuts]);

  // v17 개선 3: 선택 시 해당 오브젝트를 SVG 렌더 순서 최상위로 올리기
  const bringToFront = useCallback((type, id) => {
    const keyMap = { player: 'players', ball: 'balls', cone: 'cones', hurdle: 'hurdles', goal: 'goals', ladder: 'ladders', pole: 'poles' };
    const key = keyMap[type];
    if (!key) return;
    setActiveCuts((prev) => {
      const next = [...prev];
      const cut = { ...next[activeCurrentCut] };
      const map = { ...(cut[key] || {}) };
      if (!map[id]) return prev;
      const item = map[id];
      delete map[id];
      map[id] = item;
      cut[key] = map;
      next[activeCurrentCut] = cut;
      return next;
    });
  }, [activeCurrentCut, setActiveCuts]);

  // v17 개선 2: 보드판 전체 삭제
  const clearBoard = useCallback(() => {
    withHistory(() => {
      setActiveCuts([createEmptyCut()]);
      setActiveCurrentCut(0);
      setSelected(null);
      setPlaying(false);
      setDrawing(null);
      setTextEditor(null);
      setPathVisible(new Set());
    });
  }, [withHistory, setActiveCuts, setActiveCurrentCut]);

  const updateInCurrentCut = (key, id, patch) => {
    setActiveCuts((prev) => {
      const next = [...prev];
      const cut = { ...next[activeCurrentCut] };
      const map = { ...(cut[key] || {}) };
      map[id] = { ...map[id], ...patch };
      cut[key] = map;
      next[activeCurrentCut] = cut;
      return next;
    });
  };

  const updateAnnotationIdentity = (id, patch) => {
    setActiveCuts((prev) =>
      prev.map((cut) => {
        if (!cut.annotations?.[id]) return cut;
        return { ...cut, annotations: { ...cut.annotations, [id]: { ...cut.annotations[id], ...patch } } };
      })
    );
  };

  const updateIdentity = (key, id, patch) => {
    setActiveCuts((prev) =>
      prev.map((cut) => {
        if (!cut[key] || !cut[key][id]) return cut;
        return { ...cut, [key]: { ...cut[key], [id]: { ...cut[key][id], ...patch } } };
      })
    );
  };

  const draggingRef = useRef(null);
  const dragCommittedRef = useRef(false);
  // v6 개선 1: 클릭 vs 드래그 구분용. 포인터다운 시작 좌표 저장
  const pointerStartRef = useRef(null);

  const startDrag = (type, id, evt) => {
    if (playing) return;
    if (tool !== 'select') return;
    evt.stopPropagation();
    const p = getSVGPoint(evt);
    let obj;
    if (type === 'player') obj = activeCuts[activeCurrentCut].players[id];
    else if (type === 'ball') obj = activeCuts[activeCurrentCut].balls[id];
    else if (type === 'cone') obj = activeCuts[activeCurrentCut].cones[id];
    else if (type === 'hurdle') obj = activeCuts[activeCurrentCut].hurdles?.[id];
    else if (type === 'goal') obj = activeCuts[activeCurrentCut].goals?.[id];
    else if (type === 'ladder') obj = activeCuts[activeCurrentCut].ladders?.[id];
    else if (type === 'pole') obj = activeCuts[activeCurrentCut].poles?.[id];
    else if (type === 'annotation') obj = activeCuts[activeCurrentCut].annotations?.[id];
    if (!obj) return;

    if (type === 'annotation' && (obj.kind === 'rect' || obj.kind === 'ellipse' || obj.kind === 'text')) {
      draggingRef.current = { type, id, offsetX: p.x - obj.x, offsetY: p.y - obj.y, kind: obj.kind };
    } else if (type === 'annotation' && obj.kind === 'pen') {
      draggingRef.current = { type, id, kind: 'pen', startX: p.x, startY: p.y, startPoints: obj.points.map((pt) => ({ ...pt })) };
    } else if (type === 'annotation' && obj.kind === 'arrow') {
      draggingRef.current = { type, id, kind: 'arrow', startX: p.x, startY: p.y, startX2: obj.x, startY2: obj.y, endX2: obj.x2, endY2: obj.y2 };
    } else {
      draggingRef.current = { type, id, offsetX: p.x - obj.x, offsetY: p.y - obj.y };
    }
    dragCommittedRef.current = false;
    pointerStartRef.current = { x: p.x, y: p.y, type, id };
    setSelected({ type, id });
    // v17 개선 3: 선택 시 맨 앞으로
    bringToFront(type, id);
  };

  const startResize = (id, handle, evt) => {
    if (playing) return;
    evt.stopPropagation();
    const obj = activeCuts[activeCurrentCut].annotations?.[id];
    if (!obj) return;
    draggingRef.current = {
      type: 'annotation', id, kind: obj.kind, mode: 'resize', handle,
      startX: obj.x, startY: obj.y, startW: obj.w, startH: obj.h,
    };
    dragCommittedRef.current = false;
    setSelected({ type: 'annotation', id });
  };

  const onSvgPointerMove = (evt) => {
    const p = getSVGPoint(evt);

    if (drawing) {
      if (drawing.kind === 'rect' || drawing.kind === 'ellipse') {
        setDrawing({ ...drawing, endX: p.x, endY: p.y });
      } else if (drawing.kind === 'pen') {
        setDrawing({ ...drawing, points: [...drawing.points, { x: p.x, y: p.y }] });
      } else if (drawing.kind === 'arrow') {
        setDrawing({ ...drawing, endX: p.x, endY: p.y });
      }
      return;
    }

    const d = draggingRef.current;
    if (!d) return;

    if (!dragCommittedRef.current) {
      pushHistory(getSnapshot());
      dragCommittedRef.current = true;
    }

    if (d.mode === 'resize') {
      const { startX, startY, startW, startH, handle } = d;
      const clampedX = clamp(p.x, 0, FIELD_W);
      const clampedY = clamp(p.y, 0, FIELD_H);
      let nx = startX, ny = startY, nw = startW, nh = startH;

      if (handle.includes('n')) { nh = startY + startH - clampedY; ny = clampedY; }
      if (handle.includes('s')) { nh = clampedY - startY; }
      if (handle.includes('w')) { nw = startX + startW - clampedX; nx = clampedX; }
      if (handle.includes('e')) { nw = clampedX - startX; }

      if (nw < MIN_SHAPE_SIZE) { if (handle.includes('w')) nx = startX + startW - MIN_SHAPE_SIZE; nw = MIN_SHAPE_SIZE; }
      if (nh < MIN_SHAPE_SIZE) { if (handle.includes('n')) ny = startY + startH - MIN_SHAPE_SIZE; nh = MIN_SHAPE_SIZE; }

      updateInCurrentCut('annotations', d.id, { x: nx, y: ny, w: nw, h: nh });
      return;
    }

    if (d.type === 'annotation' && d.kind === 'pen') {
      const dx = p.x - d.startX;
      const dy = p.y - d.startY;
      const newPoints = d.startPoints.map((pt) => ({ x: pt.x + dx, y: pt.y + dy }));
      updateInCurrentCut('annotations', d.id, { points: newPoints });
    } else if (d.type === 'annotation' && d.kind === 'arrow') {
      const dx = p.x - d.startX;
      const dy = p.y - d.startY;
      updateInCurrentCut('annotations', d.id, {
        x: d.startX2 + dx, y: d.startY2 + dy,
        x2: d.endX2 + dx, y2: d.endY2 + dy,
      });
    } else if (d.type === 'annotation' && (d.kind === 'rect' || d.kind === 'ellipse' || d.kind === 'text')) {
      const nx = clamp(p.x - d.offsetX, 0, FIELD_W);
      const ny = clamp(p.y - d.offsetY, 0, FIELD_H);
      updateInCurrentCut('annotations', d.id, { x: nx, y: ny });
    } else {
      const nx = clamp(p.x - d.offsetX, 10, FIELD_W - 10);
      const ny = clamp(p.y - d.offsetY, 10, FIELD_H - 10);
      const key =
        d.type === 'player' ? 'players' :
        d.type === 'ball' ? 'balls' :
        d.type === 'cone' ? 'cones' :
        d.type === 'hurdle' ? 'hurdles' :
        d.type === 'goal' ? 'goals' :
        d.type === 'ladder' ? 'ladders' :
        d.type === 'pole' ? 'poles' : null;
      if (key) updateInCurrentCut(key, d.id, { x: nx, y: ny });
    }
  };

  const addAnnotationFromCurrent = (baseAnn) => {
    const id = uid();
    const ann = { ...baseAnn, id };
    setActiveCuts((prev) =>
      prev.map((cut, idx) => {
        if (idx < activeCurrentCut) return cut;
        return { ...cut, annotations: { ...(cut.annotations || {}), [id]: { ...ann } } };
      })
    );
    setSelected({ type: 'annotation', id });
  };

  const onSvgPointerUp = () => {
    if (drawing) {
      if (drawing.kind === 'rect' || drawing.kind === 'ellipse') {
        const x1 = Math.min(drawing.startX, drawing.endX);
        const y1 = Math.min(drawing.startY, drawing.endY);
        const w = Math.abs(drawing.endX - drawing.startX);
        const h = Math.abs(drawing.endY - drawing.startY);
        if (w > 6 && h > 6) {
          pushHistory(getSnapshot());
          addAnnotationFromCurrent({ kind: drawing.kind, x: x1, y: y1, w, h, stroke: annColor, fill: annColor, opacity: 0.25 });
        }
      } else if (drawing.kind === 'pen') {
        if (drawing.points.length >= 2) {
          pushHistory(getSnapshot());
          addAnnotationFromCurrent({ kind: 'pen', points: drawing.points, stroke: annColor, strokeWidth: 3 });
        }
      } else if (drawing.kind === 'arrow') {
        const dx = drawing.endX - drawing.startX;
        const dy = drawing.endY - drawing.startY;
        if (Math.hypot(dx, dy) > 8) {
          pushHistory(getSnapshot());
          addAnnotationFromCurrent({
            kind: 'arrow',
            x: drawing.startX, y: drawing.startY,
            x2: drawing.endX, y2: drawing.endY,
            stroke: annColor, strokeWidth: 3,
          });
        }
      }
      setDrawing(null);
      setTool('select');
      return;
    }

    // v6 개선 1: 드래그가 없었던 클릭이라면 경로 토글
    // (포인터 이동이 임계치 이하이고, 실제 위치 업데이트가 커밋되지 않았을 때)
    if (pointerStartRef.current && !dragCommittedRef.current) {
      const { type, id } = pointerStartRef.current;
      // 주석은 토글 대상 아님 (경로 개념이 없음)
      if (type === 'player' || type === 'ball' || type === 'cone' || type === 'hurdle' || type === 'goal' || type === 'ladder' || type === 'pole') {
        togglePathVisible(type, id);
      }
    }

    draggingRef.current = null;
    dragCommittedRef.current = false;
    pointerStartRef.current = null;
  };

  const onSvgPointerDown = (evt) => {
    if (playing) return;
    const p = getSVGPoint(evt);

    if (tool === 'text') { setTextEditor({ x: p.x, y: p.y }); return; }
    if (tool === 'rect' || tool === 'ellipse') { setDrawing({ kind: tool, startX: p.x, startY: p.y, endX: p.x, endY: p.y }); return; }
    if (tool === 'pen') { setDrawing({ kind: 'pen', points: [{ x: p.x, y: p.y }] }); return; }
    if (tool === 'arrow') { setDrawing({ kind: 'arrow', startX: p.x, startY: p.y, endX: p.x, endY: p.y }); return; }
    if (tool === 'select') { setSelected(null); }
  };

  const confirmText = (value) => {
    if (!textEditor) return;
    const trimmed = value.trim();
    if (trimmed) {
      pushHistory(getSnapshot());
      addAnnotationFromCurrent({ kind: 'text', x: textEditor.x, y: textEditor.y, text: trimmed, color: annColor, size: 10 });
    }
    setTextEditor(null);
    setTool('select');
  };

  useEffect(() => {
    if (!playing) { cancelAnimationFrame(rafRef.current); return; }
    if (activeCuts.length < 2) { setPlaying(false); return; }
    let last = performance.now();
    const step = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      setProgress((p) => {
        const next = p + dt * speed;
        if (next >= activeCuts.length - 1) {
          setPlaying(false);
          setActiveCurrentCut(activeCuts.length - 1);
          return activeCuts.length - 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, speed, activeCuts.length]);

  const handlePlay = () => {
    if (activeCuts.length < 2) return;
    if (playing) { setPlaying(false); return; }
    setProgress(0); setActiveCurrentCut(0); setPlaying(true);
  };

  // v6 개선 1: pathVisible 세트에 포함된 오브젝트만 흰색 점선 경로 표시
  const renderPathsForObject = (key, id, fallbackColor = 'rgba(255,255,255,0.55)') => {
    if (playing) return null;
    const type = key === 'players' ? 'player' : key === 'balls' ? 'ball' : 'cone';
    if (!pathVisible.has(`${type}:${id}`)) return null;
    const positions = activeCuts.map((c) => c[key]?.[id]).filter(Boolean);
    if (positions.length < 2) return null;
    let color = fallbackColor;
    if (key === 'players') {
      const teamKey = positions[positions.length - 1]?.team;
      if (teamKey && TEAM_PATH_COLORS[teamKey]) color = TEAM_PATH_COLORS[teamKey];
    }
    const needsOutline = color === '#0f172a' || color === '#000000' || color.toLowerCase() === 'black';
    const path = positions.reduce((acc, p, i) => acc + (i === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`), '');
    return (
      <g key={`path-${key}-${id}`} pointerEvents="none">
        {needsOutline && (
          <path d={path} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="3.5" strokeDasharray="4 4" strokeLinecap="round" />
        )}
        <path d={path} fill="none" stroke={color} strokeWidth="1.8" strokeDasharray="4 4" />
        {positions.map((p, i) => (
          <g key={i}>
            {needsOutline && <circle cx={p.x} cy={p.y} r={3.5} fill="rgba(255,255,255,0.6)" />}
            <circle cx={p.x} cy={p.y} r={2.5} fill={color} />
          </g>
        ))}
      </g>
    );
  };

  const renderActiveArrow = (key, id) => {
    if (playing) return null;
    const type = key === 'players' ? 'player' : key === 'balls' ? 'ball' : 'cone';
    if (!pathVisible.has(`${type}:${id}`)) return null;
    const a = activeCuts[activeCurrentCut]?.[key]?.[id];
    const b = activeCuts[activeCurrentCut + 1]?.[key]?.[id];
    if (!a || !b) return null;
    const dx = b.x - a.x; const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 5) return null;
    const ux = dx / len; const uy = dy / len;
    const endX = b.x - ux * 10; const endY = b.y - uy * 10;
    const arrowId = `arrow-${key}-${id}`;
    return (
      <g key={`active-${key}-${id}`} pointerEvents="none">
        <defs>
          <marker id={arrowId} markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
            <path d="M 0 0 L 8 4 L 0 8 z" fill="#fde047" />
          </marker>
        </defs>
        <line x1={a.x} y1={a.y} x2={endX} y2={endY} stroke="#fde047" strokeWidth="2.8" strokeDasharray="7 5" markerEnd={`url(#${arrowId})`} />
      </g>
    );
  };

  const selObj = React.useMemo(() => {
    if (!selected) return null;
    const cut = activeCuts[activeCurrentCut];
    if (selected.type === 'player') return cut.players[selected.id];
    if (selected.type === 'ball') return cut.balls[selected.id];
    if (selected.type === 'cone') return cut.cones[selected.id];
    if (selected.type === 'hurdle') return cut.hurdles?.[selected.id];
    if (selected.type === 'goal') return cut.goals?.[selected.id];
    if (selected.type === 'ladder') return cut.ladders?.[selected.id];
    if (selected.type === 'pole') return cut.poles?.[selected.id];
    if (selected.type === 'annotation') return cut.annotations?.[selected.id];
    return null;
  }, [selected, activeCuts, activeCurrentCut]);

  useEffect(() => {
    const handler = (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      const isEditable = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
      if (isEditable) return;

      if ((e.metaKey || e.ctrlKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); return; }
      if ((e.key === 'Backspace' || e.key === 'Delete') && selected && !playing) { e.preventDefault(); deleteSelected(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selected, playing, deleteSelected, undo]);

  return (
    <div style={styles.app}>
      {/* v11: 상단 네비게이션 바 */}
      <div style={styles.topNav}>
        <div style={styles.navBrand}>
          <div style={styles.navBrandMark}>⚽</div>
          <div>
            <div style={styles.navTeamName}>{teamInfo.name}</div>
            <div style={styles.navSeason}>{teamInfo.season}</div>
          </div>
        </div>

        <div style={styles.navTabs}>
          <NavTab active={activeTab === 'tactics'} onClick={() => setActiveTab('tactics')} icon={<LayoutGrid size={15} />} label="전술·훈련" />
          <NavTab active={activeTab === 'physical'} onClick={() => setActiveTab('physical')} icon={<Activity size={15} />} label="피지컬" />
          <NavTab active={activeTab === 'squad'} onClick={() => setActiveTab('squad')} icon={<Users size={15} />} label="선수단" badge={squad.length || null} />
          <NavTab active={activeTab === 'library'} onClick={() => setActiveTab('library')} icon={<Library size={15} />} label="라이브러리" badge={libraryTactics.length || null} />
          <NavTab active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')} icon={<BarChart3 size={15} />} label="분석" disabled />
        </div>

        <div style={styles.navActions}>
          <button style={styles.navMiniBtn} onClick={handleSave} title="저장">
            <Download size={13} /> 저장
          </button>
          <button style={styles.navMiniBtn} onClick={handleLoadClick} title="불러오기">
            <Upload size={13} /> 불러오기
          </button>
          <input ref={fileInputRef} type="file" accept="application/json,.json" onChange={handleFileChange} style={{ display: 'none' }} />
        </div>
      </div>

      {/* 탭: 선수단 */}
      {activeTab === 'squad' && (
        <SquadView
          squad={squad}
          setSquad={setSquad}
          teamInfo={teamInfo}
          setTeamInfo={setTeamInfo}
          attributeDefs={attributeDefs}
          setAttributeDefs={setAttributeDefs}
        />
      )}

      {/* 탭: 라이브러리 */}
      {activeTab === 'library' && (
        <LibraryView
          libraryTactics={libraryTactics}
          onLoadTactic={loadTacticFromLibrary}
          onDeleteTactic={deleteTacticFromLibrary}
          onRenameTactic={renameTacticInLibrary}
          libraryDrills={libraryDrills}
          onDeleteDrill={(id) => setLibraryDrills((prev) => prev.filter((e) => e.id !== id))}
          onRenameDrill={(id, newName, newCat) => setLibraryDrills((prev) => prev.map((e) => e.id === id ? { ...e, name: newName, category: newCat ?? e.category } : e))}
          onLoadDrill={(entry) => {
            // v31: 드릴도 전술·훈련 탭으로 불러옴 (통합)
            const s = entry.snapshot;
            const normalizedCuts = s.cuts.map((c) => ({
              players: c.players || {}, balls: c.balls || {}, cones: c.cones || {},
              hurdles: c.hurdles || {}, goals: c.goals || {}, annotations: c.annotations || {},
            }));
            setCuts(normalizedCuts);
            setCurrentCut(0);
            if (s.teams) setTeams(s.teams);
            if (s.bgColor) setBgColor(s.bgColor);
            if (s.bgMode) setBgMode(s.bgMode);
            setActiveTab('tactics');
            setToast({ type: 'success', message: `불러옴: ${entry.name}` });
          }}
        />
      )}

      {activeTab === 'analysis' && <ComingSoonView title="분석" desc="선수별 피지컬 추이와 팀 리포트가 곧 등장합니다" />}

      {/* v33: 피지컬 테스트 탭 */}
      {activeTab === 'physical' && (
        <PhysicalView
          physicalTests={physicalTests}
          setPhysicalTests={setPhysicalTests}
          physicalRecords={physicalRecords}
          setPhysicalRecords={setPhysicalRecords}
          physicalBoardData={physicalBoardData}
          setPhysicalBoardData={setPhysicalBoardData}
          squad={squad}
          attributeDefs={attributeDefs}
          setSquad={setSquad}
        />
      )}

      {/* 전술/훈련 탭: 같은 편집기 레이아웃 공유, 데이터만 분리 */}
      <div style={{ display: activeTab === 'tactics' ? 'flex' : 'none', flex: 1, minHeight: 0 }}>
      <aside style={styles.sidebar}>
        <button style={{ ...styles.undoBtn, opacity: history.length === 0 ? 0.4 : 1 }} onClick={undo} disabled={history.length === 0} title="되돌리기 (Ctrl/Cmd + Z)">
          <Undo2 size={13} />
          되돌리기 <span style={styles.undoBadge}>{history.length}/{HISTORY_LIMIT}</span>
        </button>
        {/* v17 개선 2: 보드판 전체 삭제 버튼 */}
        <button
          style={styles.clearBoardBtn}
          onClick={() => setClearBoardConfirm(true)}
          title="보드판 위 모든 내용 삭제"
        >
          <Trash2 size={13} /> 보드판 전체 삭제
        </button>

        {/* v16: 훈련 탭 전용 — 드릴 메타 정보 섹션 */}
        {pathVisible.size > 0 && (
          <div style={styles.pathBadge}>
            <span>🛤️ 경로 표시 중: <strong>{pathVisible.size}개</strong></span>
            <button onClick={() => setPathVisible(new Set())} style={styles.pathBadgeBtn}>모두 끄기</button>
          </div>
        )}

        <Section title="컷 관리">
          <div style={styles.cutList}>
            {activeCuts.map((_, idx) => (
              <div key={idx} style={{ ...styles.cutChip, ...(idx === activeCurrentCut ? styles.cutChipActive : {}) }}>
                <button style={styles.cutChipBtn} onClick={() => { setPlaying(false); setActiveCurrentCut(idx); }}>{idx + 1}</button>
                <button style={styles.cutAction} onClick={() => duplicateCut(idx)} title="복제">
                  <Copy size={11} />
                </button>
                {activeCuts.length > 1 && (
                  <button style={styles.cutAction} onClick={() => removeCut(idx)} title="삭제">
                    <X size={11} />
                  </button>
                )}
              </div>
            ))}
            {activeCuts.length < MAX_CUTS && (
              <button style={styles.addCutBtn} onClick={addCut}>
                <Plus size={14} /> 컷 추가
              </button>
            )}
          </div>
          <div style={styles.hint}>최대 {MAX_CUTS}컷 · 새 컷은 현재 배치 복사</div>
        </Section>

        {/* 개선 2: 포메이션 프리셋 섹션 */}
        <Section title="포메이션 프리셋">
          <div style={styles.formationGrid}>
            {Object.keys(FORMATIONS).map((key) => (
              <button
                key={key}
                onClick={() => setFormationModal(key)}
                style={styles.formationBtn}
              >
                <div style={styles.formationLabel}>{FORMATIONS[key].label}</div>
                <div style={styles.formationDesc}>{FORMATIONS[key].desc}</div>
              </button>
            ))}
          </div>
          <div style={styles.hint}>컷 {currentCut + 1}부터 11명 자동 배치</div>
        </Section>

        <Section title="팀 유니폼">
          <div style={styles.teamLegend}>
            <span>경로 색:</span>
            {TEAM_KEYS.map((k) => (
              <span key={k} style={styles.teamLegendItem}>
                <span style={{ ...styles.teamLegendDot, background: TEAM_PATH_COLORS[k], border: k === 'A' ? '1px solid rgba(255,255,255,0.4)' : 'none' }} />
                {k}
              </span>
            ))}
          </div>
          {TEAM_KEYS.map((k) => (
            <div key={k} style={styles.teamBlock}>
              {/* 팀 레이블 */}
              <div style={styles.teamBlockLabel}>팀 {k}</div>
              {/* 필드 플레이어 유니폼 */}
              <div style={styles.teamRow}>
                <div style={styles.teamSubLabel}>필드</div>
                <div style={styles.teamJerseyPreview}>
                  <MiniJersey team={teams[k]} teamKey={k} />
                </div>
                <div style={styles.colorInputs}>
                  <ColorDot color={teams[k].stripe1} onChange={(c) => setTeams({ ...teams, [k]: { ...teams[k], stripe1: c } })} title="줄1" />
                  <ColorDot color={teams[k].stripe2} onChange={(c) => setTeams({ ...teams, [k]: { ...teams[k], stripe2: c } })} title="줄2" />
                  <ColorDot color={teams[k].text} onChange={(c) => setTeams({ ...teams, [k]: { ...teams[k], text: c } })} title="글자" />
                </div>
              </div>
              {/* 골키퍼 유니폼 */}
              <div style={styles.teamRow}>
                <div style={{ ...styles.teamSubLabel, color: '#fbbf24' }}>GK</div>
                <div style={styles.teamJerseyPreview}>
                  <MiniJersey team={{ stripe1: teams[k].gkStripe1, stripe2: teams[k].gkStripe2, text: teams[k].gkText }} teamKey={k} />
                </div>
                <div style={styles.colorInputs}>
                  <ColorDot color={teams[k].gkStripe1 || '#f97316'} onChange={(c) => setTeams({ ...teams, [k]: { ...teams[k], gkStripe1: c } })} title="줄1" />
                  <ColorDot color={teams[k].gkStripe2 || '#fed7aa'} onChange={(c) => setTeams({ ...teams, [k]: { ...teams[k], gkStripe2: c } })} title="줄2" />
                  <ColorDot color={teams[k].gkText || '#111827'} onChange={(c) => setTeams({ ...teams, [k]: { ...teams[k], gkText: c } })} title="글자" />
                </div>
              </div>
            </div>
          ))}
        </Section>

        {/* v8 개선 1: 장비 색상 섹션 — 팀 D 아래에 이어서 배치 */}
        <Section title="장비 색상">
          <div style={styles.equipRow}>
            <div style={styles.equipLabel}>공</div>
            <div style={styles.equipPreview}>
              <svg width="28" height="28" viewBox="-14 -14 28 28">
                <circle cx="0" cy="0" r="10" fill={defaultBallColor} stroke="#111" strokeWidth="0.8" />
                <polygon
                  points={Array.from({ length: 5 }).map((_, i) => {
                    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
                    return `${Math.cos(a) * 4},${Math.sin(a) * 4}`;
                  }).join(' ')}
                  fill="#111"
                />
              </svg>
            </div>
            <input type="color" value={defaultBallColor} onChange={(e) => setDefaultBallColor(e.target.value)} style={styles.colorPicker} />
          </div>
          <div style={styles.equipRow}>
            <div style={styles.equipLabel}>콘</div>
            <div style={styles.equipPreview}>
              <svg width="22" height="28" viewBox="-11 -14 22 28">
                <polygon points="-7,10 7,10 2,-10 -2,-10" fill={defaultConeColor} stroke="#000" strokeWidth="0.5" />
                <polygon points="-5,-2 5,-2 4,1 -4,1" fill="#fff" opacity="0.85" />
              </svg>
            </div>
            <input type="color" value={defaultConeColor} onChange={(e) => setDefaultConeColor(e.target.value)} style={styles.colorPicker} />
          </div>
          <div style={styles.equipRow}>
            <div style={styles.equipLabel}>허들</div>
            <div style={styles.equipPreview}>
              <svg width="32" height="24" viewBox="-16 -12 32 24">
                <path d="M -12 8 L -12 -4 Q -12 -8 -8 -8 L 8 -8 Q 12 -8 12 -4 L 12 8" fill="none" stroke={defaultHurdleColor} strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>
            <input type="color" value={defaultHurdleColor} onChange={(e) => setDefaultHurdleColor(e.target.value)} style={styles.colorPicker} />
          </div>
          <div style={styles.equipRow}>
            <div style={styles.equipLabel}>골대</div>
            <div style={styles.equipPreview}>
              <svg width="38" height="22" viewBox="-19 -11 38 22">
                <path d="M -16 -6 L 16 -6 L 14 6 L -14 6 Z" fill={defaultGoalColor} opacity="0.15" />
                <line x1="-16" y1="-6" x2="16" y2="-6" stroke={defaultGoalColor} strokeWidth="2" strokeLinecap="round" />
                <line x1="-16" y1="-6" x2="-14" y2="6" stroke={defaultGoalColor} strokeWidth="2" strokeLinecap="round" />
                <line x1="16" y1="-6" x2="14" y2="6" stroke={defaultGoalColor} strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <input type="color" value={defaultGoalColor} onChange={(e) => setDefaultGoalColor(e.target.value)} style={styles.colorPicker} />
          </div>
          {/* v38: 래더/폴 색상 */}
          <div style={styles.equipRow}>
            <div style={styles.equipLabel}>래더</div>
            <div style={styles.equipPreview}>
              <svg width="38" height="18" viewBox="-19 -9 38 18">
                <line x1="-16" y1="-5" x2="16" y2="-5" stroke="#374151" strokeWidth="3" strokeLinecap="round" />
                <line x1="-16" y1="5" x2="16" y2="5" stroke="#374151" strokeWidth="3" strokeLinecap="round" />
                {[-10,-4,2,8,14].map((rx,i) => (
                  <line key={i} x1={rx} y1="-5" x2={rx} y2="5" stroke={defaultLadderColor} strokeWidth="2.5" strokeLinecap="round" />
                ))}
              </svg>
            </div>
            <input type="color" value={defaultLadderColor} onChange={(e) => setDefaultLadderColor(e.target.value)} style={styles.colorPicker} />
          </div>
          <div style={styles.equipRow}>
            <div style={styles.equipLabel}>폴</div>
            <div style={styles.equipPreview}>
              <svg width="22" height="28" viewBox="-11 -14 22 28">
                <ellipse cx="0" cy="10" rx="8" ry="3" fill="#374151" />
                <line x1="0" y1="10" x2="0" y2="-10" stroke={defaultPoleColor} strokeWidth="3" strokeLinecap="round" />
                <circle cx="0" cy="-10" r="2" fill={defaultPoleColor} />
              </svg>
            </div>
            <input type="color" value={defaultPoleColor} onChange={(e) => setDefaultPoleColor(e.target.value)} style={styles.colorPicker} />
          </div>
          <div style={styles.hint}>여기서 설정한 색으로 새 장비가 추가됩니다. 이미 배치된 장비는 고유 색상으로 유지됨.</div>
        </Section>

        <Section title="추가">
          <div style={styles.addGrid}>
            {TEAM_KEYS.map((k) => (
              <button key={k} style={{ ...styles.addBtn, borderColor: teams[k].stripe1 }} onClick={() => addPlayer(k)}>
                + 선수 {k}
              </button>
            ))}
            <button style={styles.addBtnWithColor} onClick={addBall}>
              <span>+ 공</span>
              <span style={{ ...styles.addColorDot, background: defaultBallColor }} />
            </button>
            <button style={styles.addBtnWithColor} onClick={addCone}>
              <span>+ 콘</span>
              <span style={{ ...styles.addColorDot, background: defaultConeColor }} />
            </button>
            <button style={styles.addBtnWithColor} onClick={addHurdle}>
              <span>+ 허들</span>
              <span style={{ ...styles.addColorDot, background: defaultHurdleColor }} />
            </button>
            <button style={styles.addBtnWithColor} onClick={addGoal}>
              <span>+ 미니골대</span>
              <span style={{ ...styles.addColorDot, background: defaultGoalColor, border: '1px solid rgba(0,0,0,0.3)' }} />
            </button>
            <button style={styles.addBtnWithColor} onClick={addLadder}>
              <span>+ 래더</span>
              <span style={{ ...styles.addColorDot, background: defaultLadderColor }} />
            </button>
            <button style={styles.addBtnWithColor} onClick={addPole}>
              <span>+ 폴</span>
              <span style={{ ...styles.addColorDot, background: defaultPoleColor }} />
            </button>
          </div>
          <div style={styles.hint}>컷 {currentCut + 1}부터 등장 · 색상은 아래 "장비 색상"에서 조절</div>
        </Section>

        <Section title="주석 도구">
          <div style={styles.toolGrid}>
            <ToolBtn active={tool === 'select'} onClick={() => { setTool('select'); setDrawing(null); setTextEditor(null); }} icon={<MousePointer2 size={14} />} label="선택" />
            <ToolBtn active={tool === 'rect'} onClick={() => setTool('rect')} icon={<Square size={14} />} label="사각" />
            <ToolBtn active={tool === 'ellipse'} onClick={() => setTool('ellipse')} icon={<CircleIcon size={14} />} label="원" />
            <ToolBtn active={tool === 'pen'} onClick={() => setTool('pen')} icon={<Pen size={14} />} label="펜" />
            <ToolBtn active={tool === 'text'} onClick={() => setTool('text')} icon={<Type size={14} />} label="텍스트" />
            <ToolBtn active={tool === 'arrow'} onClick={() => setTool('arrow')} icon={<MoveRight size={14} />} label="화살표" />
          </div>
          <div style={styles.annColorRow}>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>색상</span>
            <input type="color" value={annColor} onChange={(e) => setAnnColor(e.target.value)} style={styles.colorPicker} />
            <div style={styles.swatches}>
              {['#fbbf24', '#ef4444', '#3b82f6', '#10b981', '#ffffff', '#0f172a'].map((c) => (
                <button key={c} onClick={() => setAnnColor(c)} style={{ ...styles.swatch, background: c, borderColor: annColor === c ? '#fde047' : 'rgba(255,255,255,0.15)' }} />
              ))}
            </div>
          </div>
          <div style={styles.hint}>
            {tool === 'select' && '클릭해 선택 · 사각/원은 꼭지점 드래그로 크기 조절'}
            {tool === 'rect' && '드래그하여 사각 구역 그리기'}
            {tool === 'ellipse' && '드래그하여 원형 구역 그리기'}
            {tool === 'pen' && '드래그하여 자유롭게 선 그리기'}
            {tool === 'text' && '캔버스를 클릭해 텍스트 입력 (기본 10pt)'}
            {tool === 'arrow' && '드래그하여 방향 화살표 그리기'}
          </div>
        </Section>

        <Section title="선택 편집">
          {!selObj && <div style={styles.empty}>오브젝트나 주석을 선택하세요</div>}

          {selObj && selected?.type === 'player' && (
            <div style={styles.editBlock}>
              <Field label="팀">
                <div style={styles.teamPicker}>
                  {TEAM_KEYS.map((k) => (
                    <button key={k} onClick={() => updateIdentity('players', selected.id, { team: k })} style={{ ...styles.teamPickBtn, background: selObj.team === k ? teams[k].stripe1 : 'transparent', color: selObj.team === k ? teams[k].text : '#cbd5e1', borderColor: teams[k].stripe1 }}>
                      {k}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="등번호">
                <input style={styles.input} value={selObj.number} onChange={(e) => updateIdentity('players', selected.id, { number: e.target.value.slice(0, 3) })} />
              </Field>
              <Field label="이름">
                <input style={styles.input} value={selObj.name} placeholder="선수 이름" onChange={(e) => updateIdentity('players', selected.id, { name: e.target.value.slice(0, 12) })} />
              </Field>
              {/* v21: GK 토글 */}
              <Field label="포지션">
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  <button
                    onClick={() => updateIdentity('players', selected.id, { isGK: !(selObj.isGK || selObj.role === 'GK'), role: (selObj.isGK || selObj.role === 'GK') ? 'FP' : 'GK' })}
                    style={{
                      padding: '5px 12px',
                      background: (selObj.isGK || selObj.role === 'GK') ? '#fbbf24' : 'rgba(30,41,59,0.8)',
                      color: (selObj.isGK || selObj.role === 'GK') ? '#0f172a' : '#cbd5e1',
                      border: `1px solid ${(selObj.isGK || selObj.role === 'GK') ? '#fbbf24' : 'rgba(148,163,184,0.2)'}`,
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {(selObj.isGK || selObj.role === 'GK') ? '🧤 GK (클릭 시 해제)' : '🧤 GK로 설정'}
                  </button>
                  {selObj.role && selObj.role !== 'GK' && selObj.role !== 'FP' && (
                    <div style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>{selObj.role}</div>
                  )}
                </div>
              </Field>
              <button style={styles.deleteBtn} onClick={deleteSelected}>
                <Trash2 size={12} /> 이 컷부터 선수 삭제
              </button>
            </div>
          )}

          {selObj && selected?.type === 'ball' && (
            <div style={styles.editBlock}>
              <div style={styles.empty}>축구공 · 색상은 추가 시 지정됨</div>
              <button style={styles.deleteBtn} onClick={deleteSelected}>
                <Trash2 size={12} /> 이 컷부터 공 삭제
              </button>
            </div>
          )}

          {selObj && selected?.type === 'cone' && (
            <div style={styles.editBlock}>
              <div style={styles.empty}>콘 · 색상은 추가 시 지정됨</div>
              <button style={styles.deleteBtn} onClick={deleteSelected}>
                <Trash2 size={12} /> 이 컷부터 콘 삭제
              </button>
            </div>
          )}

          {/* v8 개선 2: 허들 편집 (v9: 색상 제거, 방향만) */}
          {selObj && selected?.type === 'hurdle' && (
            <div style={styles.editBlock}>
              <div style={styles.empty}>허들 · 색상은 추가 시 지정됨</div>
              <Field label={`방향: ${Math.round(selObj.rotation || 0)}°`}>
                <input
                  type="range"
                  min="0"
                  max="359"
                  step="1"
                  value={selObj.rotation || 0}
                  onChange={(e) => updateInCurrentCut('hurdles', selected.id, { rotation: parseInt(e.target.value) })}
                  style={styles.slider}
                />
                <div style={styles.rotatePresets}>
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                    <button
                      key={a}
                      onClick={() => updateInCurrentCut('hurdles', selected.id, { rotation: a })}
                      style={{
                        ...styles.rotatePresetBtn,
                        ...(Math.round(selObj.rotation || 0) === a ? styles.rotatePresetBtnActive : {}),
                      }}
                    >
                      {a}°
                    </button>
                  ))}
                </div>
              </Field>
              <div style={styles.hint}>※ 방향은 컷마다 다르게 설정 가능 (애니메이션됨)</div>
              <button style={styles.deleteBtn} onClick={deleteSelected}>
                <Trash2 size={12} /> 이 컷부터 허들 삭제
              </button>
            </div>
          )}

          {/* v8 개선 3: 미니골대 편집 (v9: 색상 제거, 방향만) */}
          {selObj && selected?.type === 'goal' && (
            <div style={styles.editBlock}>
              <div style={styles.empty}>미니골대 · 색상은 추가 시 지정됨</div>
              <Field label={`방향: ${Math.round(selObj.rotation || 0)}°`}>
                <input
                  type="range"
                  min="0"
                  max="359"
                  step="1"
                  value={selObj.rotation || 0}
                  onChange={(e) => updateInCurrentCut('goals', selected.id, { rotation: parseInt(e.target.value) })}
                  style={styles.slider}
                />
                <div style={styles.rotatePresets}>
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                    <button
                      key={a}
                      onClick={() => updateInCurrentCut('goals', selected.id, { rotation: a })}
                      style={{
                        ...styles.rotatePresetBtn,
                        ...(Math.round(selObj.rotation || 0) === a ? styles.rotatePresetBtnActive : {}),
                      }}
                    >
                      {a}°
                    </button>
                  ))}
                </div>
              </Field>
              <div style={styles.hint}>※ 노란 화살표 방향이 골대 입구입니다</div>
              <button style={styles.deleteBtn} onClick={deleteSelected}>
                <Trash2 size={12} /> 이 컷부터 골대 삭제
              </button>
            </div>
          )}

          {/* v38: 래더 편집 */}
          {selObj && selected?.type === 'ladder' && (
            <div style={styles.editBlock}>
              <div style={styles.empty}>래더 · 색상은 추가 시 지정됨</div>
              <Field label={`방향: ${Math.round(selObj.rotation || 0)}°`}>
                <input
                  type="range"
                  min="0"
                  max="359"
                  step="1"
                  value={selObj.rotation || 0}
                  onChange={(e) => updateInCurrentCut('ladders', selected.id, { rotation: parseInt(e.target.value) })}
                  style={styles.slider}
                />
                <div style={styles.rotatePresets}>
                  {[0, 45, 90, 135, 180].map((a) => (
                    <button
                      key={a}
                      onClick={() => updateInCurrentCut('ladders', selected.id, { rotation: a })}
                      style={{
                        ...styles.rotatePresetBtn,
                        ...(Math.round(selObj.rotation || 0) === a ? styles.rotatePresetBtnActive : {}),
                      }}
                    >
                      {a}°
                    </button>
                  ))}
                </div>
              </Field>
              <button style={styles.deleteBtn} onClick={deleteSelected}>
                <Trash2 size={12} /> 이 컷부터 래더 삭제
              </button>
            </div>
          )}

          {/* v38: 폴 편집 */}
          {selObj && selected?.type === 'pole' && (
            <div style={styles.editBlock}>
              <div style={styles.empty}>폴 · 색상은 추가 시 지정됨</div>
              <button style={styles.deleteBtn} onClick={deleteSelected}>
                <Trash2 size={12} /> 이 컷부터 폴 삭제
              </button>
            </div>
          )}

          {selObj && selected?.type === 'annotation' && (
            <div style={styles.editBlock}>
              <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>
                {selObj.kind === 'rect' && '사각 구역'}
                {selObj.kind === 'ellipse' && '원형 구역'}
                {selObj.kind === 'pen' && '자유 드로잉'}
                {selObj.kind === 'text' && '텍스트'}
                {selObj.kind === 'arrow' && '화살표'}
              </div>
              {(selObj.kind === 'rect' || selObj.kind === 'ellipse') && (
                <>
                  <Field label="색상">
                    <input type="color" value={selObj.stroke} onChange={(e) => updateAnnotationIdentity(selected.id, { stroke: e.target.value, fill: e.target.value })} style={styles.colorPicker} />
                  </Field>
                  <Field label={`채우기 투명도: ${Math.round((selObj.opacity || 0.25) * 100)}%`}>
                    <input type="range" min="0" max="0.6" step="0.05" value={selObj.opacity || 0.25} onChange={(e) => updateAnnotationIdentity(selected.id, { opacity: parseFloat(e.target.value) })} style={styles.slider} />
                  </Field>
                  <div style={{ ...styles.hint, marginTop: 2 }}>💡 크기는 필드의 노란 꼭지점을 드래그해 조절</div>
                </>
              )}
              {selObj.kind === 'pen' && (
                <>
                  <Field label="색상">
                    <input type="color" value={selObj.stroke} onChange={(e) => updateAnnotationIdentity(selected.id, { stroke: e.target.value })} style={styles.colorPicker} />
                  </Field>
                  <Field label={`굵기: ${selObj.strokeWidth || 3}px`}>
                    <input type="range" min="1" max="10" step="1" value={selObj.strokeWidth || 3} onChange={(e) => updateAnnotationIdentity(selected.id, { strokeWidth: parseInt(e.target.value) })} style={styles.slider} />
                  </Field>
                </>
              )}
              {selObj.kind === 'text' && (
                <>
                  <Field label="내용">
                    <input style={styles.input} value={selObj.text} onChange={(e) => updateAnnotationIdentity(selected.id, { text: e.target.value.slice(0, 30) })} />
                  </Field>
                  <Field label="색상">
                    <input type="color" value={selObj.color} onChange={(e) => updateAnnotationIdentity(selected.id, { color: e.target.value })} style={styles.colorPicker} />
                  </Field>
                  <Field label={`크기: ${selObj.size || 10}pt`}>
                    <input type="range" min="8" max="28" step="1" value={selObj.size || 10} onChange={(e) => updateAnnotationIdentity(selected.id, { size: parseInt(e.target.value) })} style={styles.slider} />
                  </Field>
                </>
              )}
              {selObj.kind === 'arrow' && (
                <>
                  <Field label="색상">
                    <input type="color" value={selObj.stroke || '#fbbf24'} onChange={(e) => updateAnnotationIdentity(selected.id, { stroke: e.target.value })} style={styles.colorPicker} />
                  </Field>
                  <Field label={`굵기: ${selObj.strokeWidth || 3}px`}>
                    <input type="range" min="1" max="10" step="1" value={selObj.strokeWidth || 3} onChange={(e) => updateAnnotationIdentity(selected.id, { strokeWidth: parseInt(e.target.value) })} style={styles.slider} />
                  </Field>
                </>
              )}
              <div style={{ ...styles.hint, marginTop: 2 }}>
                ※ 주석은 컷 {currentCut + 1}부터 유지됩니다.
              </div>
              <button style={styles.deleteBtn} onClick={deleteSelected}>
                <Trash2 size={12} /> 이 컷부터 주석 삭제
              </button>
            </div>
          )}
        </Section>

        <Section title="배경">
          {/* v7 개선 2: 기본/전술 모드 토글 */}
          <div style={styles.bgModeRow}>
            <button
              onClick={() => setBgMode('default')}
              style={{ ...styles.bgModeBtn, ...(bgMode === 'default' ? styles.bgModeBtnActive : {}) }}
            >
              기본 배경
            </button>
            <button
              onClick={() => setBgMode('tactical')}
              style={{ ...styles.bgModeBtn, ...(bgMode === 'tactical' ? styles.bgModeBtnActive : {}) }}
            >
              전술 배경
            </button>
          </div>
          <div style={styles.bgRow}>
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} style={styles.colorPicker} />
            <div style={styles.bgSwatches}>
              {['#2f8f4e', '#1e6b3a', '#3da860', '#264d3b', '#4a7c59', '#1e293b'].map((c) => (
                <button key={c} onClick={() => setBgColor(c)} style={{ ...styles.bgSwatch, background: c, borderColor: bgColor === c ? '#fde047' : 'rgba(255,255,255,0.15)' }} />
              ))}
            </div>
          </div>
          {bgMode === 'tactical' && (
            <div style={styles.hint}>좌/우 각 4×4 = 총 32구획으로 분할됨</div>
          )}

          {/* v18: 선수 크기 슬라이더 */}
          <div style={{ marginTop: 10, borderTop: '1px solid rgba(148,163,184,0.12)', paddingTop: 10 }}>
            <Field label={`선수 크기: ${Math.round(playerScale * 100)}%`}>
              <input
                type="range"
                min="0.7"
                max="1.0"
                step="0.05"
                value={playerScale}
                onChange={(e) => setPlayerScale(parseFloat(e.target.value))}
                style={{ ...styles.slider, accentColor: '#22c55e' }}
              />
              <div style={styles.scalePresetRow}>
                {[
                  { label: '70%', v: 0.7 },
                  { label: '80%', v: 0.8 },
                  { label: '90%', v: 0.9 },
                  { label: '100%', v: 1.0 },
                ].map(({ label, v }) => (
                  <button
                    key={v}
                    onClick={() => setPlayerScale(v)}
                    style={{
                      ...styles.scalePresetBtn,
                      ...(Math.abs(playerScale - v) < 0.01 ? styles.scalePresetBtnActive : {}),
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </Section>

        <Section title="애니메이션">
          <button style={{ ...styles.playBtn, opacity: activeCuts.length < 2 ? 0.5 : 1 }} onClick={handlePlay} disabled={activeCuts.length < 2}>
            {playing ? <><Pause size={14} /> 정지</> : <><Play size={14} /> 재생</>}
          </button>
          <Field label={`속도: ${speed.toFixed(2)}x`}>
            <input type="range" min="0.25" max="3" step="0.05" value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} style={styles.slider} />
          </Field>
          {activeCuts.length < 2 && <div style={styles.hint}>컷이 2개 이상이어야 재생 가능</div>}
        </Section>

        <div style={styles.shortcutBox}>
          <div style={styles.shortcutTitle}>단축키</div>
          <div style={styles.shortcutRow}><kbd style={styles.kbd}>Backspace</kbd> 선택 삭제</div>
          <div style={styles.shortcutRow}><kbd style={styles.kbd}>Ctrl/⌘</kbd> + <kbd style={styles.kbd}>Z</kbd> 되돌리기</div>
        </div>
      </aside>

      <main style={styles.main}>
        <div style={styles.canvasHeader}>
          <div style={styles.cutIndicator}>
            <span style={styles.cutIndicatorLabel}>컷</span>
            <span style={styles.cutIndicatorValue}>{displayCut + 1}</span>
            <span style={styles.cutIndicatorOf}>/ {activeCuts.length}</span>
          </div>
          {playing && <div style={styles.livePulse}>● PLAYING</div>}
          {tool !== 'select' && !playing && (
            <div style={styles.toolIndicator}>
              {tool === 'rect' && '사각 구역 그리기'}
              {tool === 'ellipse' && '원형 구역 그리기'}
              {tool === 'pen' && '펜 드로잉'}
              {tool === 'text' && '클릭하여 텍스트 입력'}
            </div>
          )}
          <div style={{ flex: 1 }} />
          {/* v22: 2D/3D 토글 */}
          <div style={styles.viewToggle}>
            <button
              onClick={() => setViewMode('2d')}
              style={{ ...styles.viewToggleBtn, ...(viewMode === '2d' ? styles.viewToggleBtnActive : {}) }}
            >
              2D
            </button>
            <button
              onClick={() => setViewMode('3d')}
              style={{ ...styles.viewToggleBtn, ...(viewMode === '3d' ? styles.viewToggleBtnActive3d : {}) }}
            >
              3D
            </button>
          </div>
          {/* v14: 라이브러리 저장/불러오기 */}
          <button style={styles.libLoadBtn} onClick={() => setActiveTab('library')} title="라이브러리 열기">
            <FolderOpen size={13} /> 라이브러리
          </button>
          <button style={styles.libSaveBtn} onClick={() => setSaveTacticModal(true)} title="현재 전술을 라이브러리에 저장">
            <Save size={13} /> 라이브러리에 저장
          </button>
        </div>

        <div style={styles.canvasWrap}>
          {/* v22: 3D 뷰 */}
          {viewMode === '3d' && (
            <ThreeDView
              onBackTo2D={() => setViewMode('2d')}
            />
          )}
          {/* 2D SVG 뷰 */}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
            width="100%"
            style={{
              display: viewMode === '2d' ? 'block' : 'none',
              maxWidth: 900,
              aspectRatio: `${FIELD_W} / ${FIELD_H}`,
              borderRadius: 12,
              boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
              background: '#000',
              cursor: tool !== 'select' ? 'crosshair' : 'default',
              touchAction: 'none',
            }}
            onPointerDown={onSvgPointerDown}
            onPointerMove={onSvgPointerMove}
            onPointerUp={onSvgPointerUp}
            onPointerLeave={onSvgPointerUp}
          >
            <FieldBackground bgColor={bgColor} mode={bgMode} />

            {allAnnIds.map((id) => {
              const ann = getAnnDisplay(id);
              if (!ann) return null;
              const sel = selected?.type === 'annotation' && selected.id === id;
              const handler = (e) => startDrag('annotation', id, e);
              const handleResize = (e, h) => startResize(id, h, e);
              if (ann.kind === 'rect') return <ZoneRect key={id} ann={ann} onPointerDown={handler} selected={sel && !playing} onHandlePointerDown={handleResize} />;
              if (ann.kind === 'ellipse') return <ZoneEllipse key={id} ann={ann} onPointerDown={handler} selected={sel && !playing} onHandlePointerDown={handleResize} />;
              if (ann.kind === 'pen') return <PenPath key={id} ann={ann} onPointerDown={handler} selected={sel} />;
              if (ann.kind === 'text') return <TextLabel key={id} ann={ann} onPointerDown={handler} selected={sel} />;
              if (ann.kind === 'arrow') return <ArrowAnnotation key={id} ann={ann} onPointerDown={handler} selected={sel} />;
              return null;
            })}

            {allPlayerIds.map((id) => renderPathsForObject('players', id))}
            {allBallIds.map((id) => renderPathsForObject('balls', id, 'rgba(255,255,200,0.55)'))}
            {allConeIds.map((id) => renderPathsForObject('cones', id, 'rgba(255,200,100,0.45)'))}
            {allHurdleIds.map((id) => renderPathsForObject('hurdles', id, 'rgba(234,179,8,0.55)'))}
            {allGoalIds.map((id) => renderPathsForObject('goals', id, 'rgba(255,255,255,0.55)'))}

            {allPlayerIds.map((id) => renderActiveArrow('players', id))}
            {allBallIds.map((id) => renderActiveArrow('balls', id))}
            {allConeIds.map((id) => renderActiveArrow('cones', id))}
            {allHurdleIds.map((id) => renderActiveArrow('hurdles', id))}
            {allGoalIds.map((id) => renderActiveArrow('goals', id))}

            {allConeIds.map((id) => {
              const c = getConeDisplay(id);
              if (!c) return null;
              return <Cone key={id} cone={c} onPointerDown={(e) => startDrag('cone', id, e)} selected={selected?.type === 'cone' && selected.id === id} />;
            })}
            {/* v8 개선 2: 허들 */}
            {allHurdleIds.map((id) => {
              const h = getHurdleDisplay(id);
              if (!h) return null;
              return <Hurdle key={id} hurdle={h} onPointerDown={(e) => startDrag('hurdle', id, e)} selected={selected?.type === 'hurdle' && selected.id === id} />;
            })}
            {/* v8 개선 3: 미니골대 */}
            {allGoalIds.map((id) => {
              const g = getGoalDisplay(id);
              if (!g) return null;
              return <MiniGoal key={id} goal={g} onPointerDown={(e) => startDrag('goal', id, e)} selected={selected?.type === 'goal' && selected.id === id} />;
            })}
            {/* v38: 래더 */}
            {Object.keys(activeCuts[activeCurrentCut]?.ladders || {}).map((id) => {
              const l = activeCuts[activeCurrentCut].ladders[id];
              if (!l) return null;
              return <Ladder key={id} ladder={l} onPointerDown={(e) => startDrag('ladder', id, e)} selected={selected?.type === 'ladder' && selected.id === id} />;
            })}
            {/* v38: 폴 */}
            {Object.keys(activeCuts[activeCurrentCut]?.poles || {}).map((id) => {
              const p = activeCuts[activeCurrentCut].poles[id];
              if (!p) return null;
              return <Pole key={id} pole={p} onPointerDown={(e) => startDrag('pole', id, e)} selected={selected?.type === 'pole' && selected.id === id} />;
            })}
            {allBallIds.map((id) => {
              const b = getBallDisplay(id);
              if (!b) return null;
              return <SoccerBall key={id} ball={b} onPointerDown={(e) => startDrag('ball', id, e)} selected={selected?.type === 'ball' && selected.id === id} />;
            })}
            {allPlayerIds.map((id) => {
              const p = getPlayerDisplay(id);
              if (!p) return null;
              return <Jersey key={id} player={p} team={teams[p.team]} scale={playerScale} onPointerDown={(e) => startDrag('player', id, e)} selected={selected?.type === 'player' && selected.id === id} />;
            })}

            {drawing && drawing.kind === 'rect' && (
              <rect x={Math.min(drawing.startX, drawing.endX)} y={Math.min(drawing.startY, drawing.endY)} width={Math.abs(drawing.endX - drawing.startX)} height={Math.abs(drawing.endY - drawing.startY)} fill={annColor} fillOpacity="0.2" stroke={annColor} strokeWidth="2.5" strokeDasharray="6 4" pointerEvents="none" />
            )}
            {drawing && drawing.kind === 'ellipse' && (() => {
              const cx = (drawing.startX + drawing.endX) / 2;
              const cy = (drawing.startY + drawing.endY) / 2;
              const rx = Math.abs(drawing.endX - drawing.startX) / 2;
              const ry = Math.abs(drawing.endY - drawing.startY) / 2;
              return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={annColor} fillOpacity="0.2" stroke={annColor} strokeWidth="2.5" strokeDasharray="6 4" pointerEvents="none" />;
            })()}
            {drawing && drawing.kind === 'pen' && drawing.points.length >= 2 && (
              <path d={drawing.points.reduce((acc, p, i) => acc + (i === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`), '')} fill="none" stroke={annColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
            )}
            {/* v29: 화살표 미리보기 */}
            {drawing && drawing.kind === 'arrow' && (() => {
              const { startX: x1, startY: y1, endX: x2, endY: y2 } = drawing;
              const dx = x2 - x1, dy = y2 - y1;
              const len = Math.hypot(dx, dy);
              if (len < 4) return null;
              const arrowId = `arrow-preview`;
              const headLen = Math.min(24, len * 0.35);
              return (
                <g pointerEvents="none">
                  <defs>
                    <marker id={arrowId} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                      <polygon points="0 0, 10 3.5, 0 7" fill={annColor} />
                    </marker>
                  </defs>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={annColor} strokeWidth="3" strokeLinecap="round" markerEnd={`url(#${arrowId})`} opacity="0.8" />
                </g>
              );
            })()}
          </svg>

          {textEditor && (
            <TextEditorOverlay
              x={textEditor.x}
              y={textEditor.y}
              fieldSize={{ w: FIELD_W, h: FIELD_H }}
              svgRef={svgRef}
              color={annColor}
              onConfirm={confirmText}
              onCancel={() => { setTextEditor(null); setTool('select'); }}
            />
          )}
        </div>

        <div style={styles.footer}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>
              <span style={styles.footerLabel}>팁</span> 선수/공/콘을 클릭하면 이동 경로 토글
            </span>
            {pathVisible.size > 0 && (
              <button
                onClick={() => setPathVisible(new Set())}
                style={styles.clearPathsBtn}
              >
                경로 {pathVisible.size}개 모두 숨기기
              </button>
            )}
          </div>
          <div style={styles.footerMeta}>
            선수 {Object.keys(activeCuts[activeCurrentCut].players).length} · 공 {Object.keys(activeCuts[activeCurrentCut].balls).length} · 콘 {Object.keys(activeCuts[activeCurrentCut].cones).length} · 허들 {Object.keys(activeCuts[activeCurrentCut].hurdles || {}).length} · 골대 {Object.keys(activeCuts[activeCurrentCut].goals || {}).length} · 주석 {Object.keys(activeCuts[activeCurrentCut].annotations || {}).length}
          </div>
        </div>
      </main>
      </div>{/* end of tactics tab wrapper */}

      {/* v14: 라이브러리 저장 모달 */}
      {saveTacticModal && (
        <SaveTacticModal
          isDrill={false}
          initialName={''}
          initialCategory={'match'}
          libraryTactics={libraryTactics}
          libraryDrills={libraryDrills}
          onSave={(meta) => {
            saveTacticToLibrary(meta);
            setSaveTacticModal(false);
          }}
          onCancel={() => setSaveTacticModal(false)}
          stats={{
            cuts: activeCuts.length,
            players: Object.values(activeCuts[activeCurrentCut]?.players || {}).length,
          }}
        />
      )}

      {/* v17 개선 2: 보드판 전체 삭제 확인 모달 */}
      {clearBoardConfirm && (
        <ConfirmModal
          title="보드판 전체 삭제"
          message={
            <div style={{ lineHeight: 1.7 }}>
              <div>보드판 위에 생성된 <strong style={{ color: '#fca5a5' }}>모든 내용을 삭제</strong>합니다.</div>
              <div style={{ marginTop: 6, fontSize: 12, color: '#94a3b8' }}>
                💡 필요하다면 <strong style={{ color: '#4ade80' }}>라이브러리에 저장</strong>하시고 삭제하세요
              </div>
            </div>
          }
          confirmLabel="전체 삭제"
          confirmColor="#ef4444"
          onConfirm={() => { clearBoard(); setClearBoardConfirm(false); }}
          onCancel={() => setClearBoardConfirm(false)}
        />
      )}

      {formationModal && (
        <FormationModal
          formationKey={formationModal}
          teams={teams}
          onConfirm={(teamKey, side) => applyFormation(formationModal, teamKey, side)}
          onCancel={() => setFormationModal(null)}
        />
      )}

      {/* v10: 불러오기 확인 다이얼로그 */}
      {loadConfirm && (
        <div style={modalStyles.backdrop} onPointerDown={() => setLoadConfirm(null)}>
          <div style={{ ...modalStyles.modal, maxWidth: 400 }} onPointerDown={(e) => e.stopPropagation()}>
            <div style={modalStyles.header}>
              <div>
                <div style={modalStyles.title}>불러오기</div>
                <div style={modalStyles.subtitle}>{loadConfirm.name}</div>
              </div>
              <button style={modalStyles.closeBtn} onClick={() => setLoadConfirm(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={modalStyles.body}>
              <div style={modalStyles.notice}>
                ⚠ 현재 작업 중인 전술이 <strong>덮어써집니다</strong>. 불러오기 전에 기존 전술을 저장해두세요.
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.6 }}>
                저장일: {loadConfirm.data.savedAt ? new Date(loadConfirm.data.savedAt).toLocaleString('ko-KR') : '알 수 없음'}<br />
                컷 수: {loadConfirm.data.state.cuts.length}개<br />
                선수 수: {Object.keys(loadConfirm.data.state.cuts[0]?.players || {}).length}명 (컷 1 기준)
              </div>
              <div style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>
                💡 덮어쓴 뒤에도 Ctrl/⌘+Z로 한 번은 이전 상태로 되돌릴 수 있어요
              </div>
            </div>
            <div style={modalStyles.footer}>
              <button style={modalStyles.cancelBtn} onClick={() => setLoadConfirm(null)}>취소</button>
              <button style={{ ...modalStyles.applyBtn, background: '#22c55e', color: '#0f172a' }} onClick={applyLoadedData}>
                <Upload size={14} /> 불러오기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* v10: 토스트 알림 */}
      {toast && (
        <div style={{ ...styles.toast, ...(toast.type === 'error' ? styles.toastError : styles.toastSuccess) }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

// ---------- 보조 ----------
const Section = ({ title, children }) => (
  <div style={styles.section}>
    <div style={styles.sectionTitle}>{title}</div>
    <div style={styles.sectionBody}>{children}</div>
  </div>
);

const Field = ({ label, children }) => (
  <div style={styles.field}>
    <div style={styles.fieldLabel}>{label}</div>
    {children}
  </div>
);

// v11: 상단 네비게이션 탭
const NavTab = ({ active, onClick, icon, label, disabled, badge }) => (
  <button
    onClick={disabled ? undefined : onClick}
    disabled={disabled}
    style={{
      ...styles.navTab,
      ...(active ? styles.navTabActive : {}),
      ...(disabled ? styles.navTabDisabled : {}),
    }}
  >
    {icon}
    <span>{label}</span>
    {badge != null && <span style={styles.navTabBadge}>{badge}</span>}
    {disabled && <span style={styles.navTabSoon}>곧</span>}
  </button>
);

// v11: "준비 중" 페이지
// ─────────────────────────────────────────────
// v33: PhysicalView — 피지컬 테스트 탭
// ─────────────────────────────────────────────
const PhysicalView = ({ physicalTests, setPhysicalTests, physicalRecords, setPhysicalRecords, physicalBoardData, setPhysicalBoardData, squad, attributeDefs, setSquad }) => {
  const [selectedTest, setSelectedTest] = React.useState(null); // 선택된 테스트
  const [filterCat, setFilterCat] = React.useState('all');
  const [showAddTest, setShowAddTest] = React.useState(false);
  const [newTestName, setNewTestName] = React.useState('');
  const [newTestUnit, setNewTestUnit] = React.useState('');
  const [newTestDesc, setNewTestDesc] = React.useState('');
  const [deleteConfirm, setDeleteConfirm] = React.useState(null);

  const filtered = physicalTests.filter(t =>
    filterCat === 'all' || t.category === filterCat
  );

  if (selectedTest) {
    return (
      <PhysicalTestDetail
        test={selectedTest}
        records={physicalRecords[selectedTest.id] || {}}
        boardData={physicalBoardData[selectedTest.id] || null}
        onSaveBoardData={(data) => setPhysicalBoardData(prev => ({ ...prev, [selectedTest.id]: data }))}
        squad={squad}
        onBack={() => setSelectedTest(null)}
        onSaveRecords={(sessionId, rows) => {
          setPhysicalRecords(prev => ({
            ...prev,
            [selectedTest.id]: {
              ...(prev[selectedTest.id] || {}),
              [sessionId]: rows,
            },
          }));
        }}
        onDeleteSession={(sessionId) => {
          setPhysicalRecords(prev => {
            const next = { ...prev };
            const sessions = { ...(next[selectedTest.id] || {}) };
            delete sessions[sessionId];
            next[selectedTest.id] = sessions;
            return next;
          });
        }}
        onDeleteTest={() => {
          setPhysicalTests(prev => prev.filter(t => t.id !== selectedTest.id));
          setSelectedTest(null);
        }}
        attributeDefs={attributeDefs}
        setSquad={setSquad}
      />
    );
  }

  return (
    <div style={physStyles.container}>
      {/* 헤더 */}
      <div style={physStyles.header}>
        <div>
          <div style={physStyles.title}>📊 피지컬 테스트</div>
          <div style={physStyles.subtitle}>측정 항목을 선택해 선수별 기록을 입력하세요</div>
        </div>
        <button
          style={physStyles.addBtn}
          onClick={() => setShowAddTest(true)}
        >
          <Plus size={14} /> 테스트 추가
        </button>
      </div>

      {/* 카테고리 필터 */}
      <div style={physStyles.filterRow}>
        {PHYSICAL_CATEGORIES.map(c => (
          <button
            key={c.key}
            onClick={() => setFilterCat(c.key)}
            style={{
              ...physStyles.filterBtn,
              ...(filterCat === c.key ? { background: `${c.color}22`, borderColor: c.color, color: c.color } : {}),
            }}
          >
            {c.emoji} {c.label}
            <span style={physStyles.filterCount}>
              {c.key === 'all' ? physicalTests.length : physicalTests.filter(t => t.category === c.key).length}
            </span>
          </button>
        ))}
      </div>

      {/* 테스트 카드 그리드 */}
      <div style={physStyles.grid}>
        {filtered.map(test => {
          const sessions = physicalRecords[test.id] || {};
          const sessionCount = Object.keys(sessions).length;
          const totalRows = Object.values(sessions).reduce((s, rows) => s + (rows?.length || 0), 0);
          const catInfo = PHYSICAL_CATEGORIES.find(c => c.key === test.category) || PHYSICAL_CATEGORIES[0];
          return (
            <div
              key={test.id}
              style={physStyles.card}
              onClick={() => setSelectedTest(test)}
            >
              <div style={{ ...physStyles.cardAccent, background: test.color }} />
              <div style={physStyles.cardIcon}>{test.icon}</div>
              <div style={physStyles.cardName}>{test.name}</div>
              <div style={physStyles.cardDesc}>{test.desc}</div>
              <div style={physStyles.cardMeta}>
                <span style={{ ...physStyles.catBadge, background: `${test.color}22`, color: test.color, borderColor: `${test.color}44` }}>
                  {catInfo.emoji} {catInfo.label}
                </span>
                <span style={physStyles.cardUnit}>단위: {test.unit}</span>
              </div>
              <div style={physStyles.cardStats}>
                <span>📅 {sessionCount}회 측정</span>
                <span>👥 {totalRows}명 기록</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 테스트 추가 모달 */}
      {showAddTest && (
        <div style={physStyles.modalBackdrop} onClick={() => setShowAddTest(false)}>
          <div style={physStyles.modal} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#f1f5f9', marginBottom: 16 }}>새 테스트 항목 추가</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div style={physStyles.modalLabel}>테스트 이름 *</div>
                <input
                  value={newTestName}
                  onChange={e => setNewTestName(e.target.value.slice(0, 40))}
                  placeholder="예: Illinois Agility Test"
                  style={physStyles.modalInput}
                  autoFocus
                />
              </div>
              <div>
                <div style={physStyles.modalLabel}>측정 단위 *</div>
                <input
                  value={newTestUnit}
                  onChange={e => setNewTestUnit(e.target.value.slice(0, 20))}
                  placeholder="예: 초 / m / 개"
                  style={physStyles.modalInput}
                />
              </div>
              <div>
                <div style={physStyles.modalLabel}>설명 (선택)</div>
                <input
                  value={newTestDesc}
                  onChange={e => setNewTestDesc(e.target.value.slice(0, 100))}
                  placeholder="테스트 방법이나 기준 설명"
                  style={physStyles.modalInput}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
              <button style={physStyles.modalCancelBtn} onClick={() => setShowAddTest(false)}>취소</button>
              <button
                style={{ ...physStyles.modalSaveBtn, opacity: newTestName.trim() && newTestUnit.trim() ? 1 : 0.5 }}
                disabled={!newTestName.trim() || !newTestUnit.trim()}
                onClick={() => {
                  const newTest = {
                    id: `custom_${Date.now()}`,
                    name: newTestName.trim(),
                    icon: '⚙️',
                    category: 'custom',
                    desc: newTestDesc.trim() || '커스텀 테스트',
                    unit: newTestUnit.trim(),
                    lowerIsBetter: false,
                    fields: [
                      { key: 'trial1', label: `1차 기록 (${newTestUnit.trim()})`, type: 'number', placeholder: '직접 입력' },
                      { key: 'trial2', label: `2차 기록 (${newTestUnit.trim()})`, type: 'number', placeholder: '직접 입력' },
                      { key: 'best',   label: `최고 기록 (${newTestUnit.trim()})`, type: 'number', placeholder: '자동 계산 또는 직접 입력' },
                      { key: 'note',   label: '비고', type: 'text', placeholder: '특이사항' },
                    ],
                    color: '#8b5cf6',
                  };
                  setPhysicalTests(prev => [...prev, newTest]);
                  setNewTestName(''); setNewTestUnit(''); setNewTestDesc('');
                  setShowAddTest(false);
                }}
              >
                <Plus size={13} /> 추가
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── 테스트 상세 화면 ─────────────────────────
const PhysicalTestDetail = ({ test, records, boardData, onSaveBoardData, squad, onBack, onSaveRecords, onDeleteSession, onDeleteTest, attributeDefs, setSquad }) => {
  const today = new Date().toISOString().slice(0, 10);

  // ── 보드판 state (전술/훈련과 동일 구조) — boardData에서 복원 ──
  const [physCuts, setPhysCuts] = React.useState(() => boardData?.cuts || [createEmptyCut()]);
  const [physCurrentCut, setPhysCurrentCut] = React.useState(() => boardData?.currentCut || 0);
  const [physSelected, setPhysSelected] = React.useState(null);
  const [physTool, setPhysTool] = React.useState('select');
  const [physAnnColor, setPhysAnnColor] = React.useState('#fbbf24');
  const [physDrawing, setPhysDrawing] = React.useState(null);
  const [physPlaying, setPhysPlaying] = React.useState(false);
  // v37: 오브젝트별 기본 색상
  const [physObjColors, setPhysObjColors] = React.useState({
    playerColor1: '#e11d48', playerColor2: '#ffffff', playerTextColor: '#111827',
    ballColor: '#ffffff', coneColor: '#f97316', hurdleColor: '#eab308', goalColor: '#ffffff',
  });
  const [physProgress, setPhysProgress] = React.useState(0);
  const [physSpeed, setPhysSpeed] = React.useState(1);
  const [physPathVisible, setPhysPathVisible] = React.useState(new Set());
  const [defaultBallColor2] = React.useState('#ffffff');
  const [defaultConeColor2] = React.useState('#f97316');
  const [defaultHurdleColor2] = React.useState('#eab308');
  const [defaultGoalColor2] = React.useState('#ffffff');
  const physSvgRef = React.useRef(null);
  const physDragRef = React.useRef(null);
  const physDragCommitted = React.useRef(false);
  const physPointerStart = React.useRef(null);
  const physRafRef = React.useRef(null);
  const physLastTime = React.useRef(null);

  // v36: 보드 데이터 자동 저장 (cuts/currentCut 변경 시)
  React.useEffect(() => {
    if (onSaveBoardData) {
      onSaveBoardData({ cuts: physCuts, currentCut: physCurrentCut });
    }
  }, [physCuts, physCurrentCut]);

  // ── 애니메이션 ──
  React.useEffect(() => {
    if (!physPlaying) { cancelAnimationFrame(physRafRef.current); physLastTime.current = null; return; }
    const loop = (ts) => {
      if (!physLastTime.current) physLastTime.current = ts;
      const dt = (ts - physLastTime.current) / 1000;
      physLastTime.current = ts;
      setPhysProgress(prev => {
        const next = prev + dt * physSpeed;
        if (next >= physCuts.length - 1) { setPhysPlaying(false); return physCuts.length - 1; }
        return next;
      });
      physRafRef.current = requestAnimationFrame(loop);
    };
    physRafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(physRafRef.current);
  }, [physPlaying, physSpeed, physCuts.length]);

  const handlePhysPlay = () => {
    if (physCuts.length < 2) return;
    if (physProgress >= physCuts.length - 1) setPhysProgress(0);
    setPhysPlaying(true);
  };

  // 현재 표시 컷
  const displayPhysCut = physPlaying ? Math.min(Math.floor(physProgress), physCuts.length - 1) : physCurrentCut;
  const cut = physCuts[displayPhysCut] || {};

  // 보간
  const getPhysDisplay = (key, id) => {
    if (!physPlaying || physCuts.length < 2) return physCuts[physCurrentCut]?.[key]?.[id];
    const i = Math.min(Math.floor(physProgress), physCuts.length - 2);
    const t = physProgress - i;
    const a = physCuts[i]?.[key]?.[id];
    const b = physCuts[i+1]?.[key]?.[id];
    if (!a) return undefined;
    if (!b) return a;
    return { ...a, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };

  // ── SVG 헬퍼 ──
  const physGetSVGPoint = (evt) => {
    const svg = physSvgRef.current; if (!svg) return {x:0,y:0};
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    const m = svg.getScreenCTM(); if (!m) return {x:0,y:0};
    return pt.matrixTransform(m.inverse());
  };

  const physStartDrag = (type, id, evt) => {
    if (physPlaying || physTool !== 'select') return;
    evt.stopPropagation();
    const p = physGetSVGPoint(evt);
    const keyMap = { player:'players', ball:'balls', cone:'cones', hurdle:'hurdles', goal:'goals', ladder:'ladders', pole:'poles', annotation:'annotations' };
    const key = keyMap[type];
    const obj = physCuts[physCurrentCut]?.[key]?.[id];
    if (!obj) return;
    physDragRef.current = { type, id, key, offsetX: p.x - (obj.x||0), offsetY: p.y - (obj.y||0) };
    physDragCommitted.current = false;
    physPointerStart.current = { x: p.x, y: p.y, type, id };
    setPhysSelected({ type, id });
    // bringToFront
    setPhysCuts(prev => {
      const next = [...prev];
      const c2 = { ...next[physCurrentCut] };
      const map = { ...(c2[key]||{}) };
      const item = map[id]; delete map[id]; map[id] = item;
      c2[key] = map; next[physCurrentCut] = c2; return next;
    });
  };

  const physOnPointerDown = (evt) => {
    if (physPlaying) return;
    const p = physGetSVGPoint(evt);
    if (physTool === 'rect' || physTool === 'ellipse') { setPhysDrawing({ kind: physTool, startX:p.x, startY:p.y, endX:p.x, endY:p.y }); return; }
    if (physTool === 'pen') { setPhysDrawing({ kind:'pen', points:[{x:p.x,y:p.y}] }); return; }
    if (physTool === 'arrow') { setPhysDrawing({ kind:'arrow', startX:p.x, startY:p.y, endX:p.x, endY:p.y }); return; }
    if (physTool === 'select') setPhysSelected(null);
  };

  const physOnPointerMove = (evt) => {
    const p = physGetSVGPoint(evt);
    if (physDrawing) {
      if (physDrawing.kind === 'rect' || physDrawing.kind === 'ellipse') setPhysDrawing({ ...physDrawing, endX:p.x, endY:p.y });
      else if (physDrawing.kind === 'pen') setPhysDrawing({ ...physDrawing, points:[...physDrawing.points,{x:p.x,y:p.y}] });
      else if (physDrawing.kind === 'arrow') setPhysDrawing({ ...physDrawing, endX:p.x, endY:p.y });
      return;
    }
    const d = physDragRef.current; if (!d) return;
    const dx = p.x - physPointerStart.current.x, dy = p.y - physPointerStart.current.y;
    if (!physDragCommitted.current && Math.hypot(dx,dy) > 4) physDragCommitted.current = true;
    if (!physDragCommitted.current) return;
    setPhysCuts(prev => {
      const next = [...prev];
      const c2 = { ...next[physCurrentCut] };
      const map = { ...(c2[d.key]||{}) };
      map[d.id] = { ...map[d.id], x: clamp(p.x - d.offsetX, 10, FIELD_W-10), y: clamp(p.y - d.offsetY, 10, FIELD_H-10) };
      c2[d.key] = map; next[physCurrentCut] = c2; return next;
    });
  };

  const physOnPointerUp = () => {
    if (physDrawing) {
      const ann = { id: uid() };
      if (physDrawing.kind === 'rect' || physDrawing.kind === 'ellipse') {
        const w = Math.abs(physDrawing.endX - physDrawing.startX), h = Math.abs(physDrawing.endY - physDrawing.startY);
        if (w > 6 && h > 6) {
          const newAnn = { ...ann, kind: physDrawing.kind, x: Math.min(physDrawing.startX, physDrawing.endX), y: Math.min(physDrawing.startY, physDrawing.endY), w, h, stroke: physAnnColor, fill: physAnnColor, opacity: 0.25 };
          setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2.annotations={...(c2.annotations||{}),[ann.id]:newAnn}; n[physCurrentCut]=c2; return n; });
        }
      } else if (physDrawing.kind === 'pen' && physDrawing.points.length >= 2) {
        const newAnn = { ...ann, kind:'pen', points: physDrawing.points, stroke: physAnnColor, strokeWidth:3 };
        setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2.annotations={...(c2.annotations||{}),[ann.id]:newAnn}; n[physCurrentCut]=c2; return n; });
      } else if (physDrawing.kind === 'arrow') {
        const dx=physDrawing.endX-physDrawing.startX, dy=physDrawing.endY-physDrawing.startY;
        if (Math.hypot(dx,dy) > 8) {
          const newAnn = { ...ann, kind:'arrow', x:physDrawing.startX, y:physDrawing.startY, x2:physDrawing.endX, y2:physDrawing.endY, stroke:physAnnColor, strokeWidth:3 };
          setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2.annotations={...(c2.annotations||{}),[ann.id]:newAnn}; n[physCurrentCut]=c2; return n; });
        }
      }
      setPhysDrawing(null); setPhysTool('select'); return;
    }
    physDragRef.current = null; physDragCommitted.current = false; physPointerStart.current = null;
  };

  const addPhysObject = (type) => {
    const id = uid();
    const x = clamp(FIELD_W*(0.25+Math.random()*0.5), 30, FIELD_W-30);
    const y = clamp(FIELD_H*(0.25+Math.random()*0.5), 30, FIELD_H-30);
    const obj = type === 'player' ? { id, team:'A', number:'?', name:'', x, y, role:'' }
      : type === 'ball' ? { id, x, y, color: defaultBallColor2 }
      : type === 'cone' ? { id, x, y, color: defaultConeColor2 }
      : type === 'hurdle' ? { id, x, y, color: defaultHurdleColor2, rotation:0 }
      : { id, x, y, color: defaultGoalColor2, rotation:0 };
    const keyMap = { player:'players', ball:'balls', cone:'cones', hurdle:'hurdles', goal:'goals', ladder:'ladders', pole:'poles' };
    setPhysCuts(prev => {
      const n=[...prev]; const c2={...n[physCurrentCut]};
      c2[keyMap[type]] = { ...(c2[keyMap[type]]||{}), [id]: obj };
      n[physCurrentCut]=c2; return n;
    });
    setPhysSelected({ type, id });
  };

  const deletePhysSelected = () => {
    if (!physSelected) return;
    const keyMap = { player:'players', ball:'balls', cone:'cones', hurdle:'hurdles', goal:'goals', ladder:'ladders', pole:'poles', annotation:'annotations' };
    const key = keyMap[physSelected.type];
    if (!key) return;
    setPhysCuts(prev => prev.map((c2, idx) => {
      if (idx < physCurrentCut) return c2;
      const { [physSelected.id]:_, ...rest } = (c2[key]||{});
      return { ...c2, [key]: rest };
    }));
    setPhysSelected(null);
  };

  const addPhysCut = () => {
    if (physCuts.length >= MAX_CUTS) return;
    const newCut = JSON.parse(JSON.stringify(physCuts[physCurrentCut]));
    setPhysCuts(prev => { const n=[...prev]; n.splice(physCurrentCut+1, 0, newCut); return n; });
    setPhysCurrentCut(physCurrentCut+1);
  };

  const removePhysCut = (idx) => {
    if (physCuts.length <= 1) return;
    setPhysCuts(prev => prev.filter((_,i)=>i!==idx));
    setPhysCurrentCut(Math.min(physCurrentCut, physCuts.length-2));
  };

  // ── 기록 state ──
  const [expandedDates, setExpandedDates] = React.useState(() => {
    const dates = Object.keys(records).sort().reverse();
    return new Set(dates.slice(0,1));
  });
  const [sessionRows, setSessionRows] = React.useState(() => {
    const copy = {};
    Object.entries(records).forEach(([d,rows]) => { copy[d] = rows ? [...rows] : []; });
    return copy;
  });
  const [newDateInput, setNewDateInput] = React.useState(today);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [showApplyModal, setShowApplyModal] = React.useState(false);
  const [applyDate, setApplyDate] = React.useState('');
  const [applyAttrKey, setApplyAttrKey] = React.useState('');
  const [applyBasis, setApplyBasis] = React.useState('name'); // 'name' | 'number'

  const allDates = Object.keys(sessionRows).sort().reverse();

  const toggleDate = (d) => setExpandedDates(prev => { const n=new Set(prev); n.has(d)?n.delete(d):n.add(d); return n; });
  const addNewDate = () => {
    if (!newDateInput) return;
    if (!sessionRows[newDateInput]) setSessionRows(prev => ({...prev,[newDateInput]:[]}));
    setExpandedDates(prev => new Set([...prev, newDateInput]));
  };
  const addRow = (date) => setSessionRows(prev => ({
    ...prev,
    [date]: [...(prev[date]||[]), {
      id:`row_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
      playerName:'', playerNumber:'',
      ...Object.fromEntries(test.fields.map(f=>[f.key,''])),
    }],
  }));
  const updateRow = (date, rowId, field, value) => setSessionRows(prev => ({
    ...prev,
    [date]: (prev[date]||[]).map(r => {
      if (r.id !== rowId) return r;
      const updated = { ...r, [field]: value };
      if ((field==='trial1'||field==='trial2') && 'best' in r) {
        const v1=parseFloat(field==='trial1'?value:r.trial1), v2=parseFloat(field==='trial2'?value:r.trial2);
        const vals=[v1,v2].filter(v=>!isNaN(v));
        if (vals.length>0) updated.best = String(test.lowerIsBetter?Math.min(...vals):Math.max(...vals));
      }
      return updated;
    }),
  }));
  const removeRow = (date, rowId) => setSessionRows(prev => ({...prev,[date]:(prev[date]||[]).filter(r=>r.id!==rowId)}));
  const saveAll = () => Object.entries(sessionRows).forEach(([date,rows]) => onSaveRecords(date,rows));
  const deleteDate = (date) => {
    setSessionRows(prev => { const n={...prev}; delete n[date]; return n; });
    onDeleteSession(date);
    setExpandedDates(prev => { const n=new Set(prev); n.delete(date); return n; });
  };

  // ── 선수단 적용 ──
  const doApply = () => {
    if (!applyAttrKey || !applyDate || !setSquad) return;
    const rows = sessionRows[applyDate] || [];
    let applied = 0;
    const skippedNames = [];

    setSquad(prev => prev.map(player => {
      const match = rows.find(r => {
        if (applyBasis === 'name') return r.playerName && r.playerName.trim() === player.name;
        return r.playerNumber && r.playerNumber.trim() === String(player.number);
      });
      if (!match) {
        // 기록 없는 선수 → 기존 값 그대로 유지
        skippedNames.push(player.name || `#${player.number}`);
        return player;
      }
      const bestVal = parseFloat(match.best || match.trial1 || '');
      if (isNaN(bestVal)) {
        skippedNames.push(player.name || `#${player.number}`);
        return player;
      }
      const attrDef = (attributeDefs||[]).find(a => a.key === applyAttrKey);
      let score = Math.round(bestVal);
      if (attrDef) {
        const { min1, min20, lowerIsBetter } = attrDef;
        const clamped = lowerIsBetter ? Math.max(min20,Math.min(min1,bestVal)) : Math.max(min1,Math.min(min20,bestVal));
        score = Math.round(1 + 19*(lowerIsBetter?(min1-clamped)/(min1-min20):(clamped-min1)/(min20-min1)));
      }
      applied++;
      return { ...player, attributes: { ...(player.attributes||{}), [applyAttrKey]: Math.max(1,Math.min(20,score)) } };
    }));

    setShowApplyModal(false);
    // 결과 알림
    const attrLabel = (attributeDefs||[]).find(a=>a.key===applyAttrKey)?.label || applyAttrKey;
    let msg = `✅ [${applyDate}] 기록 → [${attrLabel}] 적용 완료\n\n`;
    msg += `· 업데이트: ${applied}명\n`;
    if (skippedNames.length > 0) {
      msg += `· 기록 없어 유지: ${skippedNames.length}명`;
      if (skippedNames.length <= 5) msg += ` (${skippedNames.join(', ')})`;
    }
    alert(msg);
  };

  // 오브젝트 ID 목록
  const playerIds = Object.keys(cut.players||{});
  const ballIds = Object.keys(cut.balls||{});
  const coneIds = Object.keys(cut.cones||{});
  const hurdleIds = Object.keys(cut.hurdles||{});
  const goalIds = Object.keys(cut.goals||{});
  const annIds = Object.keys(cut.annotations||{});

  const selObj = physSelected ? (() => {
    const c2 = physCuts[physCurrentCut];
    if (physSelected.type==='player') return c2.players?.[physSelected.id];
    if (physSelected.type==='ball') return c2.balls?.[physSelected.id];
    if (physSelected.type==='cone') return c2.cones?.[physSelected.id];
    if (physSelected.type==='hurdle') return c2.hurdles?.[physSelected.id];
    if (physSelected.type==='goal') return c2.goals?.[physSelected.id];
    if (physSelected.type==='ladder') return c2.ladders?.[physSelected.id];
    if (physSelected.type==='pole') return c2.poles?.[physSelected.id];
    if (physSelected.type==='annotation') return c2.annotations?.[physSelected.id];
    return null;
  })() : null;

  return (
    <div style={{ display:'flex', flex:1, minHeight:0, overflow:'hidden' }}>
      {/* ── 사이드바 ── */}
      <aside style={physStyles.miniSidebar}>
        <button style={physStyles.backBtn} onClick={() => { saveAll(); onBack(); }}>← 목록</button>

        <div style={{ padding:'10px 0 8px', borderBottom:'1px solid rgba(148,163,184,0.12)', marginBottom:10 }}>
          <div style={{ fontSize:18, marginBottom:3 }}>{test.icon}</div>
          <div style={{ fontSize:11, fontWeight:900, color:'#f1f5f9', lineHeight:1.3 }}>{test.name}</div>
          <div style={{ fontSize:9, color:'#64748b', marginTop:2 }}>단위: {test.unit}</div>
        </div>

        {/* 되돌리기 + 전체삭제는 생략, 주석 도구 */}
        <div style={physStyles.sideSection}>주석 도구</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:3, marginBottom:6 }}>
          {[
            {t:'select',l:'선택',icon:'↖'},
            {t:'rect',l:'사각',icon:'□'},
            {t:'ellipse',l:'원',icon:'○'},
            {t:'pen',l:'펜',icon:'✏'},
            {t:'text',l:'텍스트',icon:'T'},
            {t:'arrow',l:'화살표',icon:'→'},
          ].map(({t,l,icon}) => (
            <button key={t} onClick={() => setPhysTool(t)}
              style={{ padding:'4px 2px', background: physTool===t?'rgba(99,102,241,0.35)':'rgba(30,41,59,0.7)', border:`1px solid ${physTool===t?'rgba(99,102,241,0.5)':'rgba(148,163,184,0.18)'}`, borderRadius:5, color: physTool===t?'#a5b4fc':'#94a3b8', fontSize:9, fontWeight:700, cursor:'pointer', textAlign:'center' }}>
              <div style={{fontSize:11}}>{icon}</div>{l}
            </button>
          ))}
        </div>
        {/* 주석 색상 */}
        <div style={{ display:'flex', gap:3, flexWrap:'wrap', marginBottom:10 }}>
          {['#fbbf24','#ef4444','#3b82f6','#10b981','#ffffff','#0f172a'].map(c => (
            <button key={c} onClick={() => setPhysAnnColor(c)}
              style={{ width:18, height:18, borderRadius:'50%', background:c, border:`2px solid ${physAnnColor===c?'#fde047':'rgba(255,255,255,0.15)'}`, cursor:'pointer', flexShrink:0 }} />
          ))}
          <input type="color" value={physAnnColor} onChange={e=>setPhysAnnColor(e.target.value)}
            style={{ width:18, height:18, borderRadius:'50%', border:'none', padding:0, cursor:'pointer', background:'transparent' }} />
        </div>

        {/* 오브젝트 추가 */}
        <div style={physStyles.sideSection}>오브젝트 추가</div>
        {/* 선수 색상 (유니폼 3가지) */}
        <div style={{ marginBottom: 6 }}>
          <div style={{ fontSize: 9, color: '#64748b', marginBottom: 3 }}>선수 유니폼 색</div>
          <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
            {['playerColor1','playerColor2','playerTextColor'].map((k, i) => {
              const labels = ['줄1','줄2','글자'];
              const defaults = ['#e11d48','#ffffff','#111827'];
              return (
                <div key={k} style={{ textAlign: 'center' }}>
                  <input type="color"
                    value={physObjColors[k] || defaults[i]}
                    onChange={e => setPhysObjColors(prev => ({ ...prev, [k]: e.target.value }))}
                    style={{ width: 22, height: 22, border: 'none', borderRadius: 4, cursor: 'pointer', display: 'block', marginBottom: 2 }}
                  />
                  <div style={{ fontSize: 8, color: '#64748b' }}>{labels[i]}</div>
                </div>
              );
            })}
          </div>
          <button onClick={() => {
            const id = uid();
            const x = clamp(FIELD_W*(0.25+Math.random()*0.5), 30, FIELD_W-30);
            const y = clamp(FIELD_H*(0.25+Math.random()*0.5), 30, FIELD_H-30);
            const teamColor = {
              stripe1: physObjColors.playerColor1 || '#e11d48',
              stripe2: physObjColors.playerColor2 || '#ffffff',
              text: physObjColors.playerTextColor || '#111827',
            };
            setPhysCuts(prev => {
              const n=[...prev]; const c2={...n[physCurrentCut]};
              c2.players={...(c2.players||{}),[id]:{id,team:'A',number:'?',name:'',x,y,role:'',_customColor:teamColor}};
              n[physCurrentCut]=c2; return n;
            }); setPhysSelected({ type:'player', id });
          }} style={{ width:'100%', padding:'5px 0', background:'rgba(30,41,59,0.7)', border:'1px solid rgba(148,163,184,0.18)', borderRadius:5, color:'#cbd5e1', fontSize:10, fontWeight:700, cursor:'pointer' }}>
            + 선수
          </button>
        </div>
        {/* 공/콘/허들/골대 각각 색상 + 추가 버튼 */}
        {[
          { t:'ball',   l:'공',    k:'ballColor',   def:'#ffffff' },
          { t:'cone',   l:'콘',    k:'coneColor',   def:'#f97316' },
          { t:'hurdle', l:'허들',  k:'hurdleColor', def:'#eab308' },
          { t:'goal',   l:'골대',  k:'goalColor',   def:'#ffffff' },
          { t:'ladder', l:'래더',  k:'ladderColor', def:'#eab308' },
          { t:'pole',   l:'폴',    k:'poleColor',   def:'#eab308' },
        ].map(({ t, l, k, def }) => (
          <div key={t} style={{ display:'flex', alignItems:'center', gap:5, marginBottom:4 }}>
            <input type="color"
              value={physObjColors[k] || def}
              onChange={e => setPhysObjColors(prev => ({ ...prev, [k]: e.target.value }))}
              style={{ width:20, height:20, border:'none', borderRadius:3, cursor:'pointer', flexShrink:0 }}
            />
            <button onClick={() => {
              const id = uid();
              const x = clamp(FIELD_W*(0.25+Math.random()*0.5), 30, FIELD_W-30);
              const y = clamp(FIELD_H*(0.25+Math.random()*0.5), 30, FIELD_H-30);
              const keyMap = { ball:'balls', cone:'cones', hurdle:'hurdles', goal:'goals', ladder:'ladders', pole:'poles' };
              const obj = { id, x, y, color: physObjColors[k] || def, ...(t==='hurdle'?{rotation:0}:{}), ...(t==='goal'?{rotation:0}:{}), ...(t==='ladder'?{rotation:0}:{}) };
              setPhysCuts(prev => {
                const n=[...prev]; const c2={...n[physCurrentCut]};
                c2[keyMap[t]]={...(c2[keyMap[t]]||{}),[id]:obj};
                n[physCurrentCut]=c2; return n;
              });
            }} style={{ flex:1, padding:'4px 0', background:'rgba(30,41,59,0.7)', border:'1px solid rgba(148,163,184,0.18)', borderRadius:5, color:'#cbd5e1', fontSize:10, fontWeight:700, cursor:'pointer' }}>
              + {l}
            </button>
          </div>
        ))}

        {/* 컷 관리 + 애니메이션 */}
        <div style={physStyles.sideSection}>컷 / 애니메이션</div>
        <div style={{ display:'flex', flexWrap:'wrap', gap:3, marginBottom:6 }}>
          {physCuts.map((_,i) => (
            <button key={i} onClick={() => { setPhysPlaying(false); setPhysCurrentCut(i); setPhysProgress(i); }}
              style={{ width:24, height:24, background: i===physCurrentCut?'#6366f1':'rgba(30,41,59,0.8)', border:'1px solid rgba(148,163,184,0.2)', borderRadius:4, color: i===physCurrentCut?'#fff':'#94a3b8', fontSize:10, fontWeight:700, cursor:'pointer' }}>
              {i+1}
            </button>
          ))}
          {physCuts.length < MAX_CUTS && (
            <button onClick={addPhysCut}
              style={{ width:24, height:24, background:'rgba(30,41,59,0.6)', border:'1px dashed rgba(148,163,184,0.3)', borderRadius:4, color:'#94a3b8', fontSize:13, cursor:'pointer' }}>+</button>
          )}
        </div>
        <div style={{ display:'flex', gap:4, marginBottom:10 }}>
          <button onClick={physPlaying ? () => setPhysPlaying(false) : handlePhysPlay}
            disabled={physCuts.length < 2}
            style={{ flex:1, padding:'5px 0', background: physPlaying?'rgba(239,68,68,0.25)':'linear-gradient(135deg,#22c55e,#16a34a)', border:'none', borderRadius:6, color:'#fff', fontSize:10, fontWeight:800, cursor: physCuts.length<2?'not-allowed':'pointer' }}>
            {physPlaying ? '⏹ 정지' : '▶ 재생'}
          </button>
        </div>

        {/* 선택 편집 */}
        {selObj && (
          <div style={{ borderTop:'1px solid rgba(148,163,184,0.12)', paddingTop:8, marginTop:4 }}>
            <div style={physStyles.sideSection}>선택 편집</div>
            {physSelected?.type === 'player' && (
              <>
                <input value={selObj.number||''} onChange={e => {
                  setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2.players={...c2.players,[physSelected.id]:{...selObj,number:e.target.value.slice(0,3)}}; n[physCurrentCut]=c2; return n; });
                }} placeholder="번호" style={{ ...physStyles.miniInput, marginBottom:3 }} />
                <input value={selObj.name||''} onChange={e => {
                  setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2.players={...c2.players,[physSelected.id]:{...selObj,name:e.target.value.slice(0,12)}}; n[physCurrentCut]=c2; return n; });
                }} placeholder="이름" style={{ ...physStyles.miniInput, marginBottom:4 }} />
                {/* 유니폼 색상 */}
                <div style={{ display:'flex', gap:4, marginBottom:4 }}>
                  {[['stripe1','줄1'],['stripe2','줄2'],['text','글자']].map(([k,l]) => (
                    <div key={k} style={{ textAlign:'center' }}>
                      <input type="color"
                        value={selObj._customColor?.[k] || (k==='stripe1'?'#e11d48':k==='stripe2'?'#ffffff':'#111827')}
                        onChange={e => {
                          const newColor = { ...(selObj._customColor||{stripe1:'#e11d48',stripe2:'#ffffff',text:'#111827'}), [k]:e.target.value };
                          setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2.players={...c2.players,[physSelected.id]:{...selObj,_customColor:newColor}}; n[physCurrentCut]=c2; return n; });
                        }}
                        style={{ width:20, height:20, border:'none', borderRadius:3, cursor:'pointer', display:'block', marginBottom:1 }}
                      />
                      <div style={{ fontSize:8, color:'#64748b' }}>{l}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {(physSelected?.type === 'cone' || physSelected?.type === 'ball' || physSelected?.type === 'hurdle' || physSelected?.type === 'goal' || physSelected?.type === 'ladder' || physSelected?.type === 'pole') && (
              <div style={{ marginBottom:4 }}>
                <div style={{ display:'flex', alignItems:'center', gap:4, marginBottom:4 }}>
                  <span style={{ fontSize:9, color:'#64748b' }}>색상</span>
                  <input type="color" value={selObj.color||'#ffffff'} onChange={e => {
                    const keyMap = {cone:'cones',ball:'balls',hurdle:'hurdles',goal:'goals',ladder:'ladders',pole:'poles'};
                    const key = keyMap[physSelected.type];
                    setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2[key]={...c2[key],[physSelected.id]:{...selObj,color:e.target.value}}; n[physCurrentCut]=c2; return n; });
                  }} style={{ width:22, height:22, border:'none', borderRadius:4, cursor:'pointer' }} />
                </div>
                {/* 회전 슬라이더 (hurdle/goal/ladder만) */}
                {(physSelected?.type === 'hurdle' || physSelected?.type === 'goal' || physSelected?.type === 'ladder') && (
                  <div>
                    <div style={{ fontSize:9, color:'#64748b', marginBottom:2 }}>방향: {Math.round(selObj.rotation||0)}°</div>
                    <input type="range" min="0" max="359" step="1" value={selObj.rotation||0}
                      onChange={e => {
                        const keyMap = {hurdle:'hurdles',goal:'goals',ladder:'ladders'};
                        const key = keyMap[physSelected.type];
                        setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2[key]={...c2[key],[physSelected.id]:{...selObj,rotation:parseInt(e.target.value)}}; n[physCurrentCut]=c2; return n; });
                      }}
                      style={{ width:'100%', accentColor:'#6366f1', marginBottom:3 }}
                    />
                    <div style={{ display:'flex', gap:2, flexWrap:'wrap' }}>
                      {[0,45,90,135,180].map(a => (
                        <button key={a} onClick={() => {
                          const keyMap = {hurdle:'hurdles',goal:'goals',ladder:'ladders'};
                          const key = keyMap[physSelected.type];
                          setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2[key]={...c2[key],[physSelected.id]:{...selObj,rotation:a}}; n[physCurrentCut]=c2; return n; });
                        }} style={{ padding:'2px 5px', background: Math.round(selObj.rotation||0)===a?'rgba(99,102,241,0.35)':'rgba(30,41,59,0.7)', border:`1px solid ${Math.round(selObj.rotation||0)===a?'rgba(99,102,241,0.5)':'rgba(148,163,184,0.18)'}`, borderRadius:4, color: Math.round(selObj.rotation||0)===a?'#a5b4fc':'#64748b', fontSize:8, cursor:'pointer' }}>
                          {a}°
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            {physSelected?.type === 'annotation' && selObj?.stroke && (
              <div style={{ display:'flex', alignItems:'center', gap:4, marginBottom:4 }}>
                <span style={{ fontSize:9, color:'#64748b' }}>색상</span>
                <input type="color" value={selObj.stroke||'#fbbf24'} onChange={e => {
                  setPhysCuts(prev => { const n=[...prev]; const c2={...n[physCurrentCut]}; c2.annotations={...c2.annotations,[physSelected.id]:{...selObj,stroke:e.target.value,fill:e.target.value}}; n[physCurrentCut]=c2; return n; });
                }} style={{ width:22, height:22, border:'none', borderRadius:4, cursor:'pointer' }} />
              </div>
            )}
            <button onClick={deletePhysSelected}
              style={{ width:'100%', padding:'4px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)', borderRadius:5, color:'#fca5a5', fontSize:9, cursor:'pointer' }}>
              삭제
            </button>
          </div>
        )}

        <div style={{ flex:1 }} />

        {/* 선수단 적용 버튼 */}
        {(attributeDefs||[]).length > 0 && allDates.length > 0 && (
          <button style={physStyles.applyBtn} onClick={() => {
            setApplyDate(allDates[0]);
            setApplyAttrKey((attributeDefs||[])[0]?.key||'');
            setShowApplyModal(true);
          }}>
            📥 선수단에 적용
          </button>
        )}
        {test.category === 'custom' && (
          <button style={physStyles.deleteTestBtn} onClick={() => setShowDeleteConfirm(true)}>
            🗑 테스트 삭제
          </button>
        )}
      </aside>

      {/* ── 오른쪽: 보드판 + 기록표 ── */}
      <div style={{ flex:1, overflowY:'auto', display:'flex', flexDirection:'column', minWidth:0 }}>
        {/* 보드판 */}
        <div style={{ padding:'12px 14px 0', flexShrink:0 }}>
          <svg
            ref={physSvgRef}
            viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
            style={{ width:'100%', maxWidth:680, aspectRatio:`${FIELD_W}/${FIELD_H}`, borderRadius:10, boxShadow:'0 6px 24px rgba(0,0,0,0.4)', background:'#1e5c2a', display:'block', cursor: physTool!=='select'?'crosshair':'default', touchAction:'none' }}
            onPointerDown={physOnPointerDown}
            onPointerMove={physOnPointerMove}
            onPointerUp={physOnPointerUp}
          >
            <FieldBackground bgColor="#2f8f4e" mode="default" />

            {/* 경로 */}
            {[...playerIds,...ballIds].map(id => {
              const type = playerIds.includes(id)?'player':'ball';
              const key = type==='player'?'players':'balls';
              if (!physPathVisible.has(`${type}:${id}`)) return null;
              const positions = physCuts.map(c2=>c2[key]?.[id]).filter(Boolean);
              if (positions.length<2) return null;
              const color = type==='player' ? '#ffffff' : '#fbbf24';
              const d = positions.reduce((acc,p,i)=>acc+(i===0?`M ${p.x} ${p.y}`:`L ${p.x} ${p.y}`),'');
              return <path key={`path-${id}`} d={d} fill="none" stroke={color} strokeWidth="1.8" strokeDasharray="4 4" pointerEvents="none" />;
            })}

            {/* 애니메이션 화살표 */}
            {!physPlaying && [...playerIds,...ballIds].map(id => {
              const type = playerIds.includes(id)?'player':'ball';
              const key = type==='player'?'players':'balls';
              if (!physPathVisible.has(`${type}:${id}`)) return null;
              const a = physCuts[physCurrentCut]?.[key]?.[id];
              const b = physCuts[physCurrentCut+1]?.[key]?.[id];
              if (!a||!b) return null;
              const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
              if(len<5)return null;
              const arrowId=`pa-${id}`;
              const ux=dx/len,uy=dy/len;
              return (
                <g key={`arrow-${id}`} pointerEvents="none">
                  <defs><marker id={arrowId} markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="#fde047"/></marker></defs>
                  <line x1={a.x} y1={a.y} x2={b.x-ux*10} y2={b.y-uy*10} stroke="#fde047" strokeWidth="2.5" strokeDasharray="6 4" markerEnd={`url(#${arrowId})`} />
                </g>
              );
            })}

            {/* 주석 */}
            {annIds.map(id => {
              const ann = cut.annotations?.[id]; if(!ann) return null;
              const sel = physSelected?.type==='annotation' && physSelected.id===id;
              const handler = e => physStartDrag('annotation', id, e);
              if (ann.kind==='rect') return <ZoneRect key={id} ann={ann} onPointerDown={handler} selected={sel} onHandlePointerDown={()=>{}} />;
              if (ann.kind==='ellipse') return <ZoneEllipse key={id} ann={ann} onPointerDown={handler} selected={sel} onHandlePointerDown={()=>{}} />;
              if (ann.kind==='pen') return <PenPath key={id} ann={ann} onPointerDown={handler} selected={sel} />;
              if (ann.kind==='text') return <TextLabel key={id} ann={ann} onPointerDown={handler} selected={sel} />;
              if (ann.kind==='arrow') return <ArrowAnnotation key={id} ann={ann} onPointerDown={handler} selected={sel} />;
              return null;
            })}

            {/* 콘 */}
            {coneIds.map(id => { const c2=getPhysDisplay('cones',id)||cut.cones?.[id]; if(!c2)return null; return <Cone key={id} cone={c2} onPointerDown={e=>physStartDrag('cone',id,e)} selected={physSelected?.type==='cone'&&physSelected.id===id} />; })}
            {/* 허들 */}
            {hurdleIds.map(id => { const h=getPhysDisplay('hurdles',id)||cut.hurdles?.[id]; if(!h)return null; return <Hurdle key={id} hurdle={h} onPointerDown={e=>physStartDrag('hurdle',id,e)} selected={physSelected?.type==='hurdle'&&physSelected.id===id} />; })}
            {/* 골대 */}
            {goalIds.map(id => { const g=getPhysDisplay('goals',id)||cut.goals?.[id]; if(!g)return null; return <MiniGoal key={id} goal={g} onPointerDown={e=>physStartDrag('goal',id,e)} selected={physSelected?.type==='goal'&&physSelected.id===id} />; })}
            {/* v38: 래더/폴 */}
            {Object.keys(cut.ladders||{}).map(id => { const l=cut.ladders[id]; if(!l)return null; return <Ladder key={id} ladder={l} onPointerDown={e=>physStartDrag('ladder',id,e)} selected={physSelected?.type==='ladder'&&physSelected.id===id} />; })}
            {Object.keys(cut.poles||{}).map(id => { const p=cut.poles[id]; if(!p)return null; return <Pole key={id} pole={p} onPointerDown={e=>physStartDrag('pole',id,e)} selected={physSelected?.type==='pole'&&physSelected.id===id} />; })}
            {/* 공 */}
            {ballIds.map(id => { const b=getPhysDisplay('balls',id)||cut.balls?.[id]; if(!b)return null; return <SoccerBall key={id} ball={b} onPointerDown={e=>physStartDrag('ball',id,e)} selected={physSelected?.type==='ball'&&physSelected.id===id} />; })}
            {/* 선수 */}
            {playerIds.map(id => { const p=getPhysDisplay('players',id)||cut.players?.[id]; if(!p)return null; const team = p._customColor ? { stripe1:p._customColor.stripe1, stripe2:p._customColor.stripe2, text:p._customColor.text, gkStripe1:'#f97316', gkStripe2:'#fed7aa', gkText:'#111' } : DEFAULT_TEAMS.A; return <Jersey key={id} player={p} team={team} scale={0.85} onPointerDown={e=>physStartDrag('player',id,e)} selected={physSelected?.type==='player'&&physSelected.id===id} />; })}

            {/* drawing preview */}
            {physDrawing?.kind==='rect' && <rect x={Math.min(physDrawing.startX,physDrawing.endX)} y={Math.min(physDrawing.startY,physDrawing.endY)} width={Math.abs(physDrawing.endX-physDrawing.startX)} height={Math.abs(physDrawing.endY-physDrawing.startY)} fill={physAnnColor} fillOpacity="0.2" stroke={physAnnColor} strokeWidth="2" strokeDasharray="5 4" pointerEvents="none" />}
            {physDrawing?.kind==='ellipse' && <ellipse cx={(physDrawing.startX+physDrawing.endX)/2} cy={(physDrawing.startY+physDrawing.endY)/2} rx={Math.abs(physDrawing.endX-physDrawing.startX)/2} ry={Math.abs(physDrawing.endY-physDrawing.startY)/2} fill={physAnnColor} fillOpacity="0.2" stroke={physAnnColor} strokeWidth="2" strokeDasharray="5 4" pointerEvents="none" />}
            {physDrawing?.kind==='pen' && physDrawing.points.length>=2 && <path d={physDrawing.points.reduce((acc,p,i)=>acc+(i===0?`M ${p.x} ${p.y}`:`L ${p.x} ${p.y}`),'')} fill="none" stroke={physAnnColor} strokeWidth="3" strokeLinecap="round" pointerEvents="none" />}
            {physDrawing?.kind==='arrow' && (() => { const dx=physDrawing.endX-physDrawing.startX,dy=physDrawing.endY-physDrawing.startY; if(Math.hypot(dx,dy)<4)return null; const aid='arrow-prev'; return <g pointerEvents="none"><defs><marker id={aid} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0 0,10 3.5,0 7" fill={physAnnColor}/></marker></defs><line x1={physDrawing.startX} y1={physDrawing.startY} x2={physDrawing.endX} y2={physDrawing.endY} stroke={physAnnColor} strokeWidth="3" strokeLinecap="round" markerEnd={`url(#${aid})`} opacity="0.8"/></g>; })()}
          </svg>

          {/* 재생 컨트롤 */}
          <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:6, maxWidth:680 }}>
            <button onClick={()=>{setPhysPlaying(false);setPhysCurrentCut(Math.max(0,physCurrentCut-1));setPhysProgress(Math.max(0,physCurrentCut-1));}} disabled={physPlaying||physCurrentCut<=0}
              style={{ width:26,height:26,background:'rgba(30,41,59,0.8)',border:'1px solid rgba(148,163,184,0.2)',borderRadius:5,color:physPlaying||physCurrentCut<=0?'#334155':'#cbd5e1',fontSize:15,cursor:physPlaying||physCurrentCut<=0?'not-allowed':'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}>‹</button>
            <button onClick={physPlaying?()=>setPhysPlaying(false):handlePhysPlay} disabled={physCuts.length<2}
              style={{ padding:'4px 14px',background:physPlaying?'rgba(239,68,68,0.25)':'linear-gradient(135deg,#22c55e,#16a34a)',border:`1px solid ${physPlaying?'rgba(239,68,68,0.4)':'transparent'}`,borderRadius:6,color:'#fff',fontSize:10,fontWeight:800,cursor:physCuts.length<2?'not-allowed':'pointer' }}>
              {physPlaying?'⏹ 정지':'▶ 재생'}
            </button>
            <button onClick={()=>{setPhysPlaying(false);const next=Math.min(physCuts.length-1,physCurrentCut+1);setPhysCurrentCut(next);setPhysProgress(next);}} disabled={physPlaying||physCurrentCut>=physCuts.length-1}
              style={{ width:26,height:26,background:'rgba(30,41,59,0.8)',border:'1px solid rgba(148,163,184,0.2)',borderRadius:5,color:physPlaying||physCurrentCut>=physCuts.length-1?'#334155':'#cbd5e1',fontSize:15,cursor:physPlaying||physCurrentCut>=physCuts.length-1?'not-allowed':'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}>›</button>
            <span style={{fontSize:10,color:'#64748b'}}>{(physPlaying?Math.min(Math.floor(physProgress),physCuts.length-1):physCurrentCut)+1}/{physCuts.length}</span>
            <div style={{flex:1}}/>
            <span style={{fontSize:9,color:'#64748b'}}>속도</span>
            {[0.5,1,2].map(s=>(
              <button key={s} onClick={()=>setPhysSpeed(s)}
                style={{padding:'2px 6px',background:physSpeed===s?'rgba(99,102,241,0.3)':'rgba(30,41,59,0.7)',border:`1px solid ${physSpeed===s?'rgba(99,102,241,0.5)':'rgba(148,163,184,0.18)'}`,borderRadius:4,color:physSpeed===s?'#a5b4fc':'#64748b',fontSize:9,fontWeight:700,cursor:'pointer'}}>
                {s}×
              </button>
            ))}
          </div>
        </div>

        {/* 기록표 */}
        <div style={{ padding:'14px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
            <div style={{ fontSize:13, fontWeight:800, color:'#f1f5f9' }}>📅 측정 기록</div>
            <div style={{ flex:1 }} />
            <input type="date" value={newDateInput} onChange={e=>setNewDateInput(e.target.value)}
              style={{ ...physStyles.miniInput, width:'auto', padding:'5px 8px' }} />
            <button onClick={addNewDate}
              style={{ padding:'5px 10px', background:'rgba(34,197,94,0.15)', border:'1px solid rgba(34,197,94,0.3)', borderRadius:6, color:'#4ade80', fontSize:11, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:4, whiteSpace:'nowrap' }}>
              <Plus size={11}/> 측정일 추가
            </button>
          </div>

          {allDates.length === 0 && (
            <div style={{ textAlign:'center', color:'#475569', fontSize:12, padding:'20px 0' }}>
              측정일을 추가하고 선수 기록을 입력해보세요
            </div>
          )}

          {allDates.map(date => {
            const rows = sessionRows[date]||[];
            const isOpen = expandedDates.has(date);
            return (
              <div key={date} style={{ marginBottom:8, border:'1px solid rgba(148,163,184,0.14)', borderRadius:10, overflow:'hidden' }}>
                <div onClick={()=>toggleDate(date)}
                  style={{ display:'flex', alignItems:'center', padding:'9px 12px', background:'rgba(30,41,59,0.65)', cursor:'pointer', userSelect:'none', gap:6 }}>
                  <span style={{ fontSize:11, fontWeight:800, color:'#cbd5e1' }}>📅 {date}</span>
                  <span style={{ fontSize:10, color:'#64748b' }}>{rows.length}명</span>
                  <span style={{ marginLeft:'auto', color:'#64748b', fontSize:11, transform: isOpen?'rotate(90deg)':'rotate(0deg)', transition:'transform 0.15s' }}>▶</span>
                  <button onClick={e=>{e.stopPropagation();saveAll();}}
                    style={{ padding:'2px 7px', background:'rgba(34,197,94,0.15)', border:'1px solid rgba(34,197,94,0.3)', borderRadius:4, color:'#4ade80', fontSize:9, fontWeight:700, cursor:'pointer' }}>저장</button>
                  <button onClick={e=>{e.stopPropagation();deleteDate(date);}}
                    style={{ padding:'2px 7px', background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:4, color:'#fca5a5', fontSize:9, cursor:'pointer' }}>삭제</button>
                </div>
                {isOpen && (
                  <div style={{ background:'rgba(15,23,42,0.45)' }}>
                    <div style={{ overflowX:'auto' }}>
                      <table style={physStyles.table}>
                        <thead><tr>
                          <th style={{...physStyles.th,width:28}}>#</th>
                          <th style={{...physStyles.th,minWidth:90}}>이름</th>
                          <th style={{...physStyles.th,width:48}}>번호</th>
                          {test.fields.map(f=><th key={f.key} style={{...physStyles.th,minWidth:95}}>{f.label}</th>)}
                          <th style={{...physStyles.th,width:30}}></th>
                        </tr></thead>
                        <tbody>
                          {rows.length===0 ? (
                            <tr><td colSpan={3+test.fields.length+1} style={physStyles.emptyRow}>아래 버튼으로 선수를 추가하세요</td></tr>
                          ) : rows.map((row,idx)=>(
                            <tr key={row.id} style={idx%2===0?physStyles.trEven:physStyles.trOdd}>
                              <td style={physStyles.td}>{idx+1}</td>
                              <td style={physStyles.td}>
                                {squad.length>0 ? (
                                  <select value={row.playerName} onChange={e=>{const pl=squad.find(p=>p.name===e.target.value);updateRow(date,row.id,'playerName',e.target.value);if(pl)updateRow(date,row.id,'playerNumber',String(pl.number||''));}} style={physStyles.selectInput}>
                                    <option value="">선택</option>
                                    {squad.map(p=><option key={p.id} value={p.name}>{p.name}</option>)}
                                  </select>
                                ) : (
                                  <input value={row.playerName} onChange={e=>updateRow(date,row.id,'playerName',e.target.value)} placeholder="이름" style={physStyles.cellInput} />
                                )}
                              </td>
                              <td style={physStyles.td}><input value={row.playerNumber} onChange={e=>updateRow(date,row.id,'playerNumber',e.target.value)} placeholder="번호" style={{...physStyles.cellInput,width:38,textAlign:'center'}} /></td>
                              {test.fields.map(f=>(
                                <td key={f.key} style={physStyles.td}>
                                  <input type={f.type==='number'?'number':'text'} value={row[f.key]||''} onChange={e=>updateRow(date,row.id,f.key,e.target.value)} placeholder={f.placeholder} style={{...physStyles.cellInput,...(f.key==='best'?{color:test.color,fontWeight:800}:{})}} />
                                </td>
                              ))}
                              <td style={physStyles.td}><button onClick={()=>removeRow(date,row.id)} style={physStyles.removeRowBtn}><X size={10}/></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ padding:'6px 10px' }}>
                      <button onClick={()=>addRow(date)} style={{ padding:'4px 10px', background:'rgba(30,41,59,0.8)', border:'1px solid rgba(148,163,184,0.18)', borderRadius:5, color:'#cbd5e1', fontSize:10, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}>
                        <Plus size={11}/> 선수 추가
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 모달들 ── */}
      {showDeleteConfirm && (
        <ConfirmModal title="테스트 삭제"
          message={<>커스텀 테스트 <strong style={{color:'#fca5a5'}}>"{test.name}"</strong>을 삭제할까요?<br/><span style={{fontSize:11,color:'#94a3b8'}}>모든 기록이 함께 삭제됩니다.</span></>}
          confirmLabel="삭제" confirmColor="#ef4444"
          onConfirm={()=>{onDeleteTest();setShowDeleteConfirm(false);}}
          onCancel={()=>setShowDeleteConfirm(false)} />
      )}

      {showApplyModal && (
        <div style={physStyles.modalBackdrop} onClick={()=>setShowApplyModal(false)}>
          <div style={{...physStyles.modal,maxWidth:380}} onClick={e=>e.stopPropagation()}>
            <div style={{fontSize:15,fontWeight:900,color:'#f1f5f9',marginBottom:4}}>📥 선수단 능력치에 적용</div>
            <div style={{fontSize:11,color:'#64748b',marginBottom:14,lineHeight:1.6}}>
              선택한 날짜의 <strong style={{color:'#fde047'}}>최고 기록(best)</strong>을 능력치 항목에 반영해요.
            </div>

            <div style={{marginBottom:10}}>
              <div style={physStyles.modalLabel}>적용할 측정일</div>
              <select value={applyDate} onChange={e=>setApplyDate(e.target.value)} style={{...physStyles.modalInput,padding:'7px 10px'}}>
                {allDates.map(d=><option key={d} value={d}>{d} ({(sessionRows[d]||[]).length}명)</option>)}
              </select>
            </div>

            <div style={{marginBottom:10}}>
              <div style={physStyles.modalLabel}>적용 기준</div>
              <div style={{display:'flex',gap:6}}>
                {[{k:'name',l:'이름으로 매칭'},{k:'number',l:'번호로 매칭'}].map(({k,l})=>(
                  <button key={k} onClick={()=>setApplyBasis(k)}
                    style={{flex:1,padding:'6px',background:applyBasis===k?'rgba(99,102,241,0.25)':'rgba(30,41,59,0.7)',border:`1px solid ${applyBasis===k?'rgba(99,102,241,0.5)':'rgba(148,163,184,0.2)'}`,borderRadius:6,color:applyBasis===k?'#a5b4fc':'#94a3b8',fontSize:11,fontWeight:700,cursor:'pointer'}}>
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div style={{marginBottom:14}}>
              <div style={physStyles.modalLabel}>반영할 능력치 항목</div>
              <div style={{display:'flex',flexDirection:'column',gap:4,maxHeight:160,overflowY:'auto'}}>
                {(attributeDefs||[]).map(attr=>(
                  <button key={attr.key} onClick={()=>setApplyAttrKey(attr.key)}
                    style={{padding:'7px 10px',background:applyAttrKey===attr.key?'rgba(34,197,94,0.15)':'rgba(30,41,59,0.7)',border:`1px solid ${applyAttrKey===attr.key?'rgba(34,197,94,0.4)':'rgba(148,163,184,0.15)'}`,borderRadius:6,color:applyAttrKey===attr.key?'#4ade80':'#cbd5e1',fontSize:12,fontWeight:600,cursor:'pointer',textAlign:'left',display:'flex',alignItems:'center',gap:8}}>
                    <span style={{fontWeight:800}}>{attr.label}</span>
                    <span style={{fontSize:10,color:'#64748b',marginLeft:'auto'}}>{attr.unit}</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={{display:'flex',gap:6}}>
              <button style={physStyles.modalCancelBtn} onClick={()=>setShowApplyModal(false)}>취소</button>
              <button
                disabled={!applyDate||!applyAttrKey}
                onClick={doApply}
                style={{...physStyles.modalSaveBtn,opacity:applyDate&&applyAttrKey?1:0.5}}>
                적용
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


// 피지컬 뷰 스타일
const physStyles = {
  container: { flex:1, overflowY:'auto', background:'#0f172a', padding:'20px 24px', minHeight:0 },
  header: { display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:18 },
  title: { fontSize:22, fontWeight:900, color:'#f1f5f9', fontFamily:"'Bebas Neue', Impact, sans-serif", letterSpacing:1.5 },
  subtitle: { fontSize:12, color:'#64748b', marginTop:2 },
  addBtn: { display:'flex', alignItems:'center', gap:6, padding:'8px 14px', background:'linear-gradient(135deg,#6366f1,#4f46e5)', border:'none', borderRadius:8, color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer' },
  filterRow: { display:'flex', flexWrap:'wrap', gap:6, marginBottom:18 },
  filterBtn: { padding:'5px 10px', background:'rgba(30,41,59,0.6)', border:'1px solid rgba(148,163,184,0.2)', borderRadius:20, color:'#94a3b8', fontSize:11, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:5 },
  filterCount: { background:'rgba(148,163,184,0.15)', padding:'1px 6px', borderRadius:10, fontSize:10 },
  grid: { display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(260px, 1fr))', gap:14 },
  card: { position:'relative', background:'rgba(15,23,42,0.8)', border:'1px solid rgba(148,163,184,0.15)', borderRadius:12, padding:'16px 16px 14px 20px', cursor:'pointer', transition:'all 0.18s', overflow:'hidden' },
  cardAccent: { position:'absolute', left:0, top:0, bottom:0, width:4, borderRadius:'12px 0 0 12px' },
  cardIcon: { fontSize:28, marginBottom:8 },
  cardName: { fontSize:14, fontWeight:800, color:'#f1f5f9', marginBottom:5, lineHeight:1.3 },
  cardDesc: { fontSize:11, color:'#64748b', lineHeight:1.5, marginBottom:10 },
  cardMeta: { display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 },
  catBadge: { padding:'2px 8px', borderRadius:10, fontSize:10, fontWeight:700, border:'1px solid' },
  cardUnit: { fontSize:10, color:'#475569', fontFamily:'monospace' },
  cardStats: { display:'flex', gap:10, fontSize:10, color:'#475569' },
  // 상세 화면
  miniSidebar: { width:180, flexShrink:0, background:'rgba(15,23,42,0.95)', borderRight:'1px solid rgba(148,163,184,0.1)', padding:'14px 12px', display:'flex', flexDirection:'column', overflowY:'auto' },
  backBtn: { padding:'6px 10px', background:'rgba(30,41,59,0.8)', border:'1px solid rgba(148,163,184,0.2)', borderRadius:7, color:'#94a3b8', fontSize:12, fontWeight:700, cursor:'pointer', marginBottom:10, textAlign:'left' },
  miniInput: { width:'100%', padding:'6px 8px', background:'rgba(15,23,42,0.8)', border:'1px solid rgba(148,163,184,0.2)', borderRadius:5, color:'#e2e8f0', fontSize:11, outline:'none', boxSizing:'border-box' },
  applyBtn: { padding:'7px 10px', background:'rgba(34,197,94,0.12)', border:'1px solid rgba(34,197,94,0.25)', borderRadius:7, color:'#4ade80', fontSize:11, fontWeight:700, cursor:'pointer', marginBottom:5, textAlign:'center' },
  deleteTestBtn: { padding:'7px 10px', background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:7, color:'#fca5a5', fontSize:11, cursor:'pointer', textAlign:'center' },
  // 테이블
  table: { width:'100%', borderCollapse:'collapse', fontSize:12 },
  th: { padding:'8px 10px', background:'rgba(15,23,42,0.9)', color:'#64748b', fontWeight:700, fontSize:11, textAlign:'left', whiteSpace:'nowrap', borderBottom:'1px solid rgba(148,163,184,0.1)' },
  td: { padding:'6px 8px', borderBottom:'1px solid rgba(148,163,184,0.06)' },
  trEven: { background:'rgba(15,23,42,0.5)' },
  trOdd: { background:'rgba(30,41,59,0.25)' },
  emptyRow: { padding:'18px', textAlign:'center', color:'#475569', fontSize:11 },
  cellInput: { background:'rgba(15,23,42,0.8)', border:'1px solid rgba(148,163,184,0.15)', borderRadius:5, color:'#e2e8f0', fontSize:11, padding:'4px 7px', width:'100%', outline:'none', boxSizing:'border-box' },
  selectInput: { background:'rgba(15,23,42,0.8)', border:'1px solid rgba(148,163,184,0.15)', borderRadius:5, color:'#e2e8f0', fontSize:11, padding:'4px 5px', width:'100%', outline:'none' },
  removeRowBtn: { background:'transparent', border:'none', color:'#475569', cursor:'pointer', padding:3, display:'flex', alignItems:'center' },
  // 모달
  modalBackdrop: { position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center' },
  modal: { background:'#1e293b', border:'1px solid rgba(148,163,184,0.2)', borderRadius:14, padding:'20px 22px', width:'90%', maxWidth:420 },
  modalLabel: { fontSize:11, fontWeight:700, color:'#94a3b8', marginBottom:5, letterSpacing:0.5 },
  modalInput: { width:'100%', padding:'8px 10px', background:'rgba(15,23,42,0.8)', border:'1px solid rgba(148,163,184,0.25)', borderRadius:7, color:'#f1f5f9', fontSize:13, outline:'none', boxSizing:'border-box' },
  modalCancelBtn: { flex:1, padding:'8px', background:'rgba(30,41,59,0.8)', border:'1px solid rgba(148,163,184,0.2)', borderRadius:7, color:'#94a3b8', fontSize:12, fontWeight:700, cursor:'pointer' },
  modalSaveBtn: { flex:1, padding:'8px', background:'linear-gradient(135deg,#22c55e,#16a34a)', border:'none', borderRadius:7, color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 },
};


const ComingSoonView = ({ title, desc }) => (
  <div style={styles.comingSoon}>
    <div style={styles.comingSoonCard}>
      <div style={styles.comingSoonIcon}>🚧</div>
      <div style={styles.comingSoonTitle}>{title}</div>
      <div style={styles.comingSoonDesc}>{desc}</div>
      <div style={styles.comingSoonBadge}>곧 만나볼 수 있어요</div>
    </div>
  </div>
);

// v15: 훈련 탭 임시 안내 (다음 회차에 본격 편집기 추가 예정)
const TrainingComingSoon = ({ drillCount, onGoToTactics }) => (
  <div style={styles.comingSoon}>
    <div style={{ ...styles.comingSoonCard, maxWidth: 520 }}>
      <div style={styles.comingSoonIcon}>🏃</div>
      <div style={styles.comingSoonTitle}>훈련</div>
      <div style={{ ...styles.comingSoonDesc, marginBottom: 24 }}>
        훈련 탭은 전술 탭과 동일한 시뮬레이션 환경에<br />
        <strong style={{ color: '#cbd5e1' }}>드릴 메타정보</strong> (시간 · 강도 · 세트 · 반복)를 더한<br />
        <strong style={{ color: '#cbd5e1' }}>독립적인 작업 공간</strong>으로 구축됩니다.
      </div>
      <div style={trainPreviewStyles.featureGrid}>
        <div style={trainPreviewStyles.featureCard}>
          <div style={trainPreviewStyles.featureIcon}>⏱️</div>
          <div style={trainPreviewStyles.featureLabel}>드릴 타이머</div>
          <div style={trainPreviewStyles.featureDesc}>세트 × 반복 × 휴식 자동 진행</div>
        </div>
        <div style={trainPreviewStyles.featureCard}>
          <div style={trainPreviewStyles.featureIcon}>👥</div>
          <div style={trainPreviewStyles.featureLabel}>선수 투입</div>
          <div style={trainPreviewStyles.featureDesc}>스쿼드에서 드릴 참여 선수 선택</div>
        </div>
        <div style={trainPreviewStyles.featureCard}>
          <div style={trainPreviewStyles.featureIcon}>📦</div>
          <div style={trainPreviewStyles.featureLabel}>장비 체크</div>
          <div style={trainPreviewStyles.featureDesc}>필요한 콘 · 허들 · 골대 자동 카운트</div>
        </div>
        <div style={trainPreviewStyles.featureCard}>
          <div style={trainPreviewStyles.featureIcon}>📚</div>
          <div style={trainPreviewStyles.featureLabel}>라이브러리 저장</div>
          <div style={trainPreviewStyles.featureDesc}>완성된 드릴은 카드로 보관 ({drillCount}개 저장됨)</div>
        </div>
      </div>
      <div style={{ ...styles.comingSoonBadge, marginTop: 20 }}>
        다음 업데이트에 공개됩니다
      </div>
      <div style={{ marginTop: 14, fontSize: 12, color: '#94a3b8' }}>
        그동안 <button onClick={onGoToTactics} style={trainPreviewStyles.linkBtn}>전술 탭</button>에서<br />
        시뮬레이션을 만들어 라이브러리에 저장해보세요
      </div>
    </div>
  </div>
);

// v11: 선수단 뷰
const SquadView = ({ squad, setSquad, teamInfo, setTeamInfo, attributeDefs, setAttributeDefs }) => {
  const [filterGroup, setFilterGroup] = useState('ALL');
  const [searchQ, setSearchQ] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTeamName, setEditingTeamName] = useState(false);
  const [attributeEditorOpen, setAttributeEditorOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  // v42: 체크 토글 안내 토스트
  const [checkToast, setCheckToast] = useState(null); // { msg, timer }

  // 체크 토글 처리
  const toggleIncluded = (player) => {
    const newVal = !player.included;
    setSquad(squad.map(p => p.id === player.id ? { ...p, included: newVal } : p));
    // 1초 안내 토스트
    if (checkToast?.timer) clearTimeout(checkToast.timer);
    const msg = newVal
      ? `✓ ${player.name || '선수'}의 능력치를 평균에 포함합니다`
      : `✗ ${player.name || '선수'}의 능력치를 평균에 포함하지 않습니다`;
    const timer = setTimeout(() => setCheckToast(null), 1500);
    setCheckToast({ msg, timer, positive: newVal });
  };

  // 체크된 선수들의 능력치 평균 계산
  const includedPlayers = squad.filter(p => p.included);
  const avgAttributes = React.useMemo(() => {
    if (includedPlayers.length === 0 || attributeDefs.length === 0) return null;
    const sums = {};
    attributeDefs.forEach(def => { sums[def.key] = 0; });
    includedPlayers.forEach(p => {
      attributeDefs.forEach(def => {
        sums[def.key] += (p.attributes?.[def.key] || 0);
      });
    });
    const avgs = {};
    attributeDefs.forEach(def => {
      avgs[def.key] = sums[def.key] / includedPlayers.length;
    });
    return avgs;
  }, [includedPlayers, attributeDefs]);

  const filtered = squad
    .filter((p) => (filterGroup === 'ALL' ? true : getPositionGroup(p.position) === filterGroup))
    .filter((p) => {
      if (!searchQ.trim()) return true;
      const q = searchQ.toLowerCase();
      return p.name.toLowerCase().includes(q) || String(p.number).includes(q) || (p.position || '').toLowerCase().includes(q);
    })
    .sort((a, b) => (parseInt(a.number) || 0) - (parseInt(b.number) || 0));

  const groupCounts = {
    ALL: squad.length,
    GK: squad.filter((p) => getPositionGroup(p.position) === 'GK').length,
    DF: squad.filter((p) => getPositionGroup(p.position) === 'DF').length,
    MF: squad.filter((p) => getPositionGroup(p.position) === 'MF').length,
    FW: squad.filter((p) => getPositionGroup(p.position) === 'FW').length,
  };

  const addNewPlayer = () => {
    const usedNumbers = new Set(squad.map((p) => parseInt(p.number) || 0));
    let n = 1;
    while (usedNumbers.has(n)) n++;
    // v12: attributeDefs 기반으로 기본 능력치 채움
    const defaultAttributes = {};
    attributeDefs.forEach((a) => { defaultAttributes[a.key] = 10; });
    const newPlayer = {
      id: Math.random().toString(36).slice(2, 10),
      name: '새 선수',
      number: String(n),
      age: 18,
      position: 'CM',
      foot: 'R',
      attributes: defaultAttributes,
      condition: 'good',
      notes: '',
    };
    setSquad([...squad, newPlayer]);
    setEditingId(newPlayer.id);
  };

  const updatePlayer = (id, patch) => {
    setSquad(squad.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePlayer = (id) => {
    setSquad(squad.filter((p) => p.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const editingPlayer = squad.find((p) => p.id === editingId);

  const stats = React.useMemo(() => {
    if (squad.length === 0) return null;
    const avgAttr = {};
    attributeDefs.forEach(({ key }) => {
      avgAttr[key] = squad.reduce((s, p) => s + (p.attributes?.[key] || 0), 0) / squad.length;
    });
    const avgAge = squad.reduce((s, p) => s + (p.age || 0), 0) / squad.length;
    const injured = squad.filter((p) => p.condition === 'injured').length;
    const avail = squad.length - injured;
    const attrCount = attributeDefs.length || 1;
    return { avgAttr, avgAge, injured, avail, attrCount };
  }, [squad, attributeDefs]);

  return (
    <div style={squadStyles.container}>
      {/* v42: 체크 토글 안내 토스트 */}
      {checkToast && (
        <div style={{
          position: 'fixed', bottom: 80, left: '50%', transform: 'translateX(-50%)',
          padding: '10px 20px',
          background: checkToast.positive ? 'rgba(34,197,94,0.92)' : 'rgba(100,116,139,0.92)',
          color: '#fff', borderRadius: 10, fontSize: 13, fontWeight: 700,
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          zIndex: 9999, whiteSpace: 'nowrap', pointerEvents: 'none',
          backdropFilter: 'blur(8px)',
          transition: 'opacity 0.3s',
        }}>
          {checkToast.msg}
        </div>
      )}
      <div style={squadStyles.header}>
        <div style={squadStyles.headerLeft}>
          {editingTeamName ? (
            <input
              autoFocus
              value={teamInfo.name}
              onChange={(e) => setTeamInfo({ ...teamInfo, name: e.target.value })}
              onBlur={() => setEditingTeamName(false)}
              onKeyDown={(e) => { if (e.key === 'Enter') setEditingTeamName(false); }}
              style={squadStyles.teamNameInput}
            />
          ) : (
            <div style={squadStyles.teamName} onClick={() => setEditingTeamName(true)} title="클릭해서 팀 이름 변경">
              {teamInfo.name} <Edit3 size={14} style={{ opacity: 0.5, marginLeft: 4 }} />
            </div>
          )}
          <div style={squadStyles.teamSub}>{teamInfo.season} · 총 {squad.length}명</div>
        </div>

        {stats && (
          <div style={squadStyles.statGrid}>
            <StatPill label="가용 선수" value={`${stats.avail}/${squad.length}`} color="#22c55e" />
            <StatPill label="부상" value={stats.injured} color={stats.injured > 0 ? '#ef4444' : '#64748b'} />
            <StatPill label="평균 나이" value={stats.avgAge.toFixed(1)} color="#3b82f6" />
            <StatPill label="평균 능력" value={(Object.values(stats.avgAttr).reduce((a, b) => a + b, 0) / stats.attrCount).toFixed(1)} color="#fbbf24" />
          </div>
        )}
      </div>

      <div style={squadStyles.controls}>
        <div style={squadStyles.filterTabs}>
          {['ALL', 'GK', 'DF', 'MF', 'FW'].map((g) => (
            <button
              key={g}
              onClick={() => setFilterGroup(g)}
              style={{
                ...squadStyles.filterTab,
                ...(filterGroup === g ? squadStyles.filterTabActive : {}),
                ...(filterGroup === g && g !== 'ALL' ? { borderColor: POSITION_GROUPS[g]?.color, color: POSITION_GROUPS[g]?.color } : {}),
              }}
            >
              {g === 'ALL' ? '전체' : POSITION_GROUPS[g].label}
              <span style={squadStyles.filterCount}>{groupCounts[g]}</span>
            </button>
          ))}
        </div>
        <div style={squadStyles.searchBox}>
          <Search size={14} style={{ color: '#64748b' }} />
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="이름/번호/포지션 검색"
            style={squadStyles.searchInput}
          />
        </div>
        <button style={squadStyles.addPlayerBtn} onClick={addNewPlayer}>
          <UserPlus size={14} /> 선수 추가
        </button>
        <button style={squadStyles.attrConfigBtn} onClick={() => setAttributeEditorOpen(true)} title="능력치 항목 편집">
          <Edit3 size={13} /> 능력치 항목
        </button>
      </div>

      <div style={squadStyles.grid}>
        {filtered.map((p) => (
          <PlayerCard
            key={p.id}
            player={p}
            onEdit={() => setEditingId(p.id)}
            attributeDefs={attributeDefs}
            avgAttributes={p.included ? avgAttributes : null}
            onToggleInclude={() => toggleIncluded(p)}
          />
        ))}
        {filtered.length === 0 && (
          <div style={squadStyles.empty}>
            {squad.length === 0 ? (
              <>
                <div style={{ fontSize: 48, marginBottom: 12 }}>👥</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>아직 선수가 없어요</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>선수를 추가해서 팀을 꾸려보세요</div>
                <button style={squadStyles.addPlayerBtn} onClick={addNewPlayer}>
                  <UserPlus size={14} /> 첫 선수 추가
                </button>
              </>
            ) : (
              <div style={{ color: '#94a3b8' }}>검색 조건에 맞는 선수가 없어요</div>
            )}
          </div>
        )}
      </div>

      {editingPlayer && (
        <PlayerEditModal
          player={editingPlayer}
          attributeDefs={attributeDefs}
          onChange={(patch) => updatePlayer(editingPlayer.id, patch)}
          onDelete={() => setDeleteConfirm(editingPlayer)}
          onClose={() => setEditingId(null)}
        />
      )}

      {/* v13: 선수 삭제 확인 모달 */}
      {deleteConfirm && (
        <ConfirmModal
          title="선수 삭제"
          message={<>정말 <strong style={{ color: '#fca5a5' }}>#{deleteConfirm.number} {deleteConfirm.name}</strong> 선수를 삭제하시겠어요?<br />이 작업은 되돌릴 수 없어요.</>}
          confirmLabel="삭제"
          confirmColor="#ef4444"
          onConfirm={() => {
            removePlayer(deleteConfirm.id);
            setDeleteConfirm(null);
          }}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {/* v12: 능력치 항목 편집 모달 */}
      {attributeEditorOpen && (
        <AttributeEditorModal
          attributeDefs={attributeDefs}
          setAttributeDefs={setAttributeDefs}
          squad={squad}
          setSquad={setSquad}
          onClose={() => setAttributeEditorOpen(false)}
        />
      )}
    </div>
  );
};

const StatPill = ({ label, value, color }) => (
  <div style={{ ...squadStyles.statPill, borderColor: color }}>
    <div style={{ ...squadStyles.statPillValue, color }}>{value}</div>
    <div style={squadStyles.statPillLabel}>{label}</div>
  </div>
);

// v37: 방사형 그래프 (레이더 차트) 컴포넌트
const RadarChart = ({ attributes, attributeDefs, size = 120, color = '#6366f1', avgAttributes = null }) => {
  if (!attributeDefs || attributeDefs.length === 0) return null;
  const defs = attributeDefs.slice(0, 8);
  const n = defs.length;
  if (n < 3) return null;

  const cx = size / 2, cy = size / 2;
  const maxR = size / 2 - 14;
  const step = (Math.PI * 2) / n;
  const startAngle = -Math.PI / 2;

  const getPoint = (i, r) => ({
    x: cx + r * Math.cos(startAngle + i * step),
    y: cy + r * Math.sin(startAngle + i * step),
  });

  const gridLevels = [0.33, 0.66, 1.0];
  const gridPaths = gridLevels.map(level => {
    const pts = Array.from({ length: n }, (_, i) => getPoint(i, maxR * level));
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';
  });

  const values = defs.map(d => Math.max(0, Math.min(20, attributes?.[d.key] ?? 0)) / 20);
  const valuePts = values.map((v, i) => getPoint(i, maxR * v));
  const valuePath = valuePts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';

  // 평균 다각형
  const avgValues = avgAttributes ? defs.map(d => Math.max(0, Math.min(20, avgAttributes?.[d.key] ?? 0)) / 20) : null;
  const avgPts = avgValues ? avgValues.map((v, i) => getPoint(i, maxR * v)) : null;
  const avgPath = avgPts ? avgPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z' : null;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
      {/* 축 선 */}
      {Array.from({ length: n }, (_, i) => {
        const outer = getPoint(i, maxR);
        return <line key={i} x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="rgba(148,163,184,0.18)" strokeWidth="0.8" />;
      })}

      {/* 배경 격자 */}
      {gridPaths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="rgba(148,163,184,0.15)" strokeWidth={i === 2 ? 1.2 : 0.7} />
      ))}

      {/* 평균 다각형 (점선) */}
      {avgPath && (
        <path d={avgPath} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" strokeDasharray="3 2" strokeLinejoin="round" />
      )}

      {/* 개인 능력치 채움 */}
      <path d={valuePath} fill={`${color}30`} stroke={color} strokeWidth="1.8" strokeLinejoin="round" />

      {/* 개인 능력치 점 */}
      {valuePts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="2.5" fill={color} />
      ))}

      {/* 라벨 */}
      {defs.map((d, i) => {
        const outer = getPoint(i, maxR + 10);
        const fontSize = size < 130 ? 7 : 8;
        const label = d.label.length <= 2 ? d.label : d.label.slice(0, 2);
        return (
          <text key={i} x={outer.x} y={outer.y}
            textAnchor="middle" dominantBaseline="middle"
            fontSize={fontSize} fontWeight="700"
            fill="rgba(148,163,184,0.8)"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
};

const PlayerCard = ({ player, onEdit, attributeDefs, avgAttributes, onToggleInclude }) => {
  const group = getPositionGroup(player.position);
  const groupColor = POSITION_GROUPS[group]?.color || '#64748b';
  const condition = CONDITION_OPTIONS.find((c) => c.value === player.condition) || CONDITION_OPTIONS[0];
  const attrCount = attributeDefs.length || 1;
  const overall = attributeDefs.reduce((s, a) => s + (player.attributes?.[a.key] || 0), 0) / attrCount;

  return (
    <div style={squadStyles.card} onClick={onEdit}>
      <div style={{ ...squadStyles.cardAccent, background: groupColor }} />

      {/* v42: 체크 버튼 (우측 상단) */}
      <button
        onClick={e => { e.stopPropagation(); onToggleInclude && onToggleInclude(); }}
        title={player.included ? '평균에서 제외' : '평균에 포함'}
        style={{
          position: 'absolute', top: 8, right: 8,
          width: 20, height: 20,
          background: player.included ? groupColor : 'rgba(30,41,59,0.7)',
          border: `1.5px solid ${player.included ? groupColor : 'rgba(148,163,184,0.3)'}`,
          borderRadius: 5,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', zIndex: 2, flexShrink: 0,
          transition: 'all 0.15s',
        }}
      >
        {player.included && (
          <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
            <path d="M1 4L4 7.5L10 1" stroke={player.included ? '#fff' : 'transparent'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </button>

      <div style={squadStyles.cardHeader}>
        <div style={{ ...squadStyles.cardNumber, color: groupColor }}>#{player.number}</div>
        <div style={{ ...squadStyles.cardPosBadge, background: groupColor }}>{player.position}</div>
      </div>
      <div style={squadStyles.cardName}>{player.name}</div>
      <div style={squadStyles.cardMeta}>
        <span>만 {player.age}세</span>
        <span>·</span>
        <span>{player.foot === 'L' ? '왼발' : player.foot === 'R' ? '오른발' : '양발'}</span>
      </div>

      {/* 방사형 그래프 + 바 나란히 */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '8px 0 4px' }}>
        {attributeDefs.length >= 3 && (
          <div style={{ flexShrink: 0 }}>
            <RadarChart
              attributes={player.attributes}
              attributeDefs={attributeDefs}
              size={90}
              color={groupColor}
              avgAttributes={avgAttributes}
            />
          </div>
        )}
        <div style={{ ...squadStyles.cardAttributes, flex: 1 }}>
          {attributeDefs.map(({ key, label }) => {
            const val = player.attributes?.[key] || 0;
            const avg = avgAttributes?.[key];
            return (
              <div key={key} style={squadStyles.attrRow}>
                <span style={squadStyles.attrIcon}>{label.slice(0, 3)}</span>
                <div style={{ ...squadStyles.attrBar, position: 'relative' }}>
                  {/* 개인 능력치 바 */}
                  <div style={{ ...squadStyles.attrFill, width: `${(val / 20) * 100}%`, background: groupColor }} />
                  {/* 평균 마커 */}
                  {avg != null && (
                    <div style={{
                      position: 'absolute', top: 0, bottom: 0,
                      left: `${(avg / 20) * 100}%`,
                      width: 1.5,
                      background: 'rgba(255,255,255,0.7)',
                      transform: 'translateX(-50%)',
                    }} />
                  )}
                </div>
                <span style={squadStyles.attrVal}>{val}</span>
                {/* 평균값 표시 */}
                {avg != null && (
                  <span style={{ fontSize: 8, color: 'rgba(255,255,255,0.45)', width: 18, textAlign: 'right', fontFamily: 'monospace', flexShrink: 0 }}>
                    {Math.round(avg)}
                  </span>
                )}
              </div>
            );
          })}
          {avgAttributes && (
            <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.35)', marginTop: 3, textAlign: 'right' }}>
              ┤ = 팀 평균
            </div>
          )}
        </div>
      </div>

      <div style={squadStyles.cardFooter}>
        <div style={{ ...squadStyles.cardOverall, borderColor: groupColor }}>
          <div style={squadStyles.cardOverallLabel}>OVR</div>
          <div style={{ ...squadStyles.cardOverallValue, color: groupColor }}>{Math.round(overall)}</div>
        </div>
        <div style={{ ...squadStyles.cardCondition, color: condition.color }}>
          {condition.emoji} {condition.label}
        </div>
      </div>
    </div>
  );
};

const PlayerEditModal = ({ player, attributeDefs, onChange, onDelete, onClose }) => {
  const group = getPositionGroup(player.position);
  const groupColor = POSITION_GROUPS[group]?.color || '#64748b';

  // 점수(1~20)를 실측값으로 변환
  const scoreToMeasurement = (def, score) => {
    if (!def) return null;
    const t = (score - 1) / 19; // 0..1
    const val = def.lowerIsBetter
      ? def.min1 + (def.min20 - def.min1) * t
      : def.min1 + (def.min20 - def.min1) * t;
    // 소수점 정리
    const decimals = Math.abs(def.min20 - def.min1) < 2 ? 2 : Math.abs(def.min20 - def.min1) < 20 ? 1 : 0;
    return val.toFixed(decimals);
  };

  return (
    <div style={modalStyles.backdrop} onPointerDown={onClose}>
      <div style={{ ...modalStyles.modal, maxWidth: 520 }} onPointerDown={(e) => e.stopPropagation()}>
        <div style={modalStyles.header}>
          <div>
            <div style={{ ...modalStyles.title, color: groupColor }}>
              #{player.number} {player.name}
            </div>
            <div style={modalStyles.subtitle}>{player.position} · 만 {player.age}세</div>
          </div>
          <button style={modalStyles.closeBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ ...modalStyles.body, maxHeight: '70vh', overflowY: 'auto' }}>
          <div style={modalStyles.fieldLabel}>기본 정보</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <div style={squadStyles.modalFieldLabel}>이름</div>
              <input
                value={player.name}
                onChange={(e) => onChange({ name: e.target.value.slice(0, 15) })}
                style={squadStyles.modalInput}
              />
            </div>
            <div>
              <div style={squadStyles.modalFieldLabel}>등번호</div>
              <input
                value={player.number}
                onChange={(e) => onChange({ number: e.target.value.replace(/\D/g, '').slice(0, 2) })}
                style={squadStyles.modalInput}
              />
            </div>
            <div>
              <div style={squadStyles.modalFieldLabel}>나이</div>
              <input
                type="number"
                min="10"
                max="50"
                value={player.age}
                onChange={(e) => onChange({ age: parseInt(e.target.value) || 0 })}
                style={squadStyles.modalInput}
              />
            </div>
            <div>
              <div style={squadStyles.modalFieldLabel}>선호발</div>
              <div style={{ display: 'flex', gap: 4 }}>
                {[{ v: 'L', l: '왼발' }, { v: 'R', l: '오른발' }, { v: 'B', l: '양발' }].map((o) => (
                  <button
                    key={o.v}
                    onClick={() => onChange({ foot: o.v })}
                    style={{
                      flex: 1,
                      padding: '6px 0',
                      background: player.foot === o.v ? groupColor : 'transparent',
                      color: player.foot === o.v ? '#0f172a' : '#cbd5e1',
                      border: `1px solid ${player.foot === o.v ? groupColor : 'rgba(148,163,184,0.3)'}`,
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {o.l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ ...modalStyles.fieldLabel, marginTop: 10 }}>포지션</div>
          <div style={squadStyles.posGrid}>
            {POSITIONS.map((p) => {
              const g = getPositionGroup(p);
              const gc = POSITION_GROUPS[g]?.color;
              const active = player.position === p;
              return (
                <button
                  key={p}
                  onClick={() => onChange({ position: p })}
                  style={{
                    padding: '6px 0',
                    background: active ? gc : 'transparent',
                    color: active ? '#0f172a' : '#cbd5e1',
                    border: `1px solid ${active ? gc : 'rgba(148,163,184,0.2)'}`,
                    borderRadius: 5,
                    fontSize: 10,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <div style={{ ...modalStyles.fieldLabel, marginTop: 10 }}>능력치 (1~20)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {attributeDefs.map((def) => {
              const { key, label, unit } = def;
              const score = player.attributes?.[key] || 10;
              const measured = scoreToMeasurement(def, score);
              const showMeasured = unit && unit !== '점수';
              return (
                <div key={key} style={squadStyles.attrEditRow}>
                  <div style={squadStyles.attrEditLabel}>
                    <span>{label}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    step="1"
                    value={score}
                    onChange={(e) => onChange({ attributes: { ...player.attributes, [key]: parseInt(e.target.value) } })}
                    style={{ flex: 1, accentColor: groupColor }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: 56 }}>
                    <div style={{ ...squadStyles.attrEditValue, color: groupColor }}>{score}</div>
                    {showMeasured && (
                      <div style={{ fontSize: 9, color: '#94a3b8', fontFamily: 'monospace', letterSpacing: 0.2 }}>
                        ≈ {measured}{def.unit.startsWith('초') || def.unit.startsWith('점수') ? '' : ''} {unit.replace(/^.*?\(|\)$/g, '') || unit}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ ...modalStyles.fieldLabel, marginTop: 10 }}>현재 컨디션</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
            {CONDITION_OPTIONS.map((c) => (
              <button
                key={c.value}
                onClick={() => onChange({ condition: c.value })}
                style={{
                  padding: '8px 0',
                  background: player.condition === c.value ? c.color : 'transparent',
                  color: player.condition === c.value ? '#0f172a' : '#cbd5e1',
                  border: `1px solid ${player.condition === c.value ? c.color : 'rgba(148,163,184,0.2)'}`,
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>

          <div style={{ ...modalStyles.fieldLabel, marginTop: 10 }}>메모</div>
          <textarea
            value={player.notes || ''}
            onChange={(e) => onChange({ notes: e.target.value.slice(0, 200) })}
            placeholder="부상 이력, 특이사항 등"
            rows={2}
            style={{ ...squadStyles.modalInput, resize: 'vertical', fontFamily: 'inherit' }}
          />
        </div>

        <div style={modalStyles.footer}>
          <button
            style={{ ...modalStyles.cancelBtn, color: '#fca5a5', borderColor: 'rgba(239,68,68,0.4)' }}
            onClick={onDelete}
          >
            <Trash2 size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} /> 선수 삭제
          </button>
          <button style={{ ...modalStyles.applyBtn, background: groupColor, color: '#0f172a' }} onClick={onClose}>
            완료
          </button>
        </div>
      </div>
    </div>
  );
};

// v13: 범용 확인 모달
const ConfirmModal = ({ title, message, confirmLabel = '확인', cancelLabel = '취소', confirmColor = '#22c55e', onConfirm, onCancel, zOffset = 0 }) => {
  return (
    <div style={{ ...modalStyles.backdrop, zIndex: 100 + zOffset }} onPointerDown={onCancel || onConfirm}>
      <div style={{ ...modalStyles.modal, maxWidth: 380 }} onPointerDown={(e) => e.stopPropagation()}>
        <div style={modalStyles.header}>
          <div>
            <div style={modalStyles.title}>{title}</div>
          </div>
          {onCancel && (
            <button style={modalStyles.closeBtn} onClick={onCancel}>
              <X size={16} />
            </button>
          )}
        </div>
        <div style={{ ...modalStyles.body, fontSize: 13, color: '#cbd5e1', lineHeight: 1.6 }}>
          {message}
        </div>
        <div style={modalStyles.footer}>
          {onCancel && (
            <button style={modalStyles.cancelBtn} onClick={onCancel}>{cancelLabel}</button>
          )}
          <button
            style={{ ...modalStyles.applyBtn, background: confirmColor, color: confirmColor === '#fde047' || confirmColor === '#fbbf24' || confirmColor === '#22c55e' ? '#0f172a' : 'white' }}
            onClick={onConfirm}
            autoFocus
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

// v12: 능력치 항목 편집 모달
const AttributeEditorModal = ({ attributeDefs, setAttributeDefs, squad, setSquad, onClose }) => {
  const [defs, setDefs] = React.useState(attributeDefs);
  // v41: iconPickerFor 제거됨 (이모지 피커 삭제)
  // v13: 항목 삭제 확인 / 기본값 되돌리기 확인 / 최소 1개 경고
  const [removeConfirmKey, setRemoveConfirmKey] = React.useState(null);
  const [resetConfirm, setResetConfirm] = React.useState(false);
  const [alertMsg, setAlertMsg] = React.useState(null);

  const updateDef = (key, patch) => {
    setDefs((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  };

  // v13: 삭제 요청 → 커스텀 확인 모달 열기
  const requestRemoveDef = (key) => {
    if (defs.length <= 1) {
      setAlertMsg('최소 1개의 능력치 항목은 필요합니다.');
      return;
    }
    setRemoveConfirmKey(key);
  };

  const confirmRemoveDef = () => {
    setDefs((prev) => prev.filter((d) => d.key !== removeConfirmKey));
    setRemoveConfirmKey(null);
  };

  const moveDef = (key, dir) => {
    setDefs((prev) => {
      const idx = prev.findIndex((d) => d.key === key);
      if (idx < 0) return prev;
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
      return next;
    });
  };

  const addDef = () => {
    if (defs.length >= 8) return; // v37: 최대 8개
    const newKey = `attr_${Math.random().toString(36).slice(2, 8)}`;
    setDefs([
      ...defs,
      {
        key: newKey,
        label: '새 항목',
        unit: '점수',
        min1: 1,
        min20: 20,
        lowerIsBetter: false,
      },
    ]);
  };

  // v13: 기본값 복귀도 커스텀 확인
  const requestResetToDefaults = () => setResetConfirm(true);
  const confirmResetToDefaults = () => {
    setDefs(DEFAULT_ATTRIBUTES);
    setResetConfirm(false);
  };

  const handleSaveChanges = () => {
    // 제거된 항목 찾아서 선수 데이터에서도 정리
    const oldKeys = attributeDefs.map((d) => d.key);
    const newKeys = defs.map((d) => d.key);
    const removedKeys = oldKeys.filter((k) => !newKeys.includes(k));
    const addedKeys = newKeys.filter((k) => !oldKeys.includes(k));

    if (removedKeys.length > 0 || addedKeys.length > 0) {
      setSquad((prev) =>
        prev.map((p) => {
          const newAttrs = { ...(p.attributes || {}) };
          removedKeys.forEach((k) => { delete newAttrs[k]; });
          addedKeys.forEach((k) => {
            if (newAttrs[k] == null) newAttrs[k] = 10; // 기본값
          });
          return { ...p, attributes: newAttrs };
        })
      );
    }

    setAttributeDefs(defs);
    onClose();
  };

  return (
    <div style={modalStyles.backdrop} onPointerDown={onClose}>
      <div style={{ ...modalStyles.modal, maxWidth: 640 }} onPointerDown={(e) => e.stopPropagation()}>
        <div style={modalStyles.header}>
          <div>
            <div style={modalStyles.title}>능력치 항목 편집</div>
            <div style={modalStyles.subtitle}>팀 전체 공통으로 적용되는 능력치 항목</div>
          </div>
          <button style={modalStyles.closeBtn} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ ...modalStyles.body, maxHeight: '65vh', overflowY: 'auto' }}>
          <div style={modalStyles.notice}>
            💡 각 항목은 <strong>1~20점 스케일</strong>로 저장돼요. 실측 단위(초/m/횟수)를 지정하면, 1점과 20점에 해당하는 실측값을 기준으로 자동 환산됩니다.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
            {defs.map((def, idx) => (
              <div key={def.key} style={attrEditStyles.defCard}>
                {/* 순서 버튼 */}
                <div style={attrEditStyles.orderCol}>
                  <button
                    onClick={() => moveDef(def.key, -1)}
                    disabled={idx === 0}
                    style={{ ...attrEditStyles.orderBtn, opacity: idx === 0 ? 0.3 : 1 }}
                    title="위로"
                  >▲</button>
                  <button
                    onClick={() => moveDef(def.key, 1)}
                    disabled={idx === defs.length - 1}
                    style={{ ...attrEditStyles.orderBtn, opacity: idx === defs.length - 1 ? 0.3 : 1 }}
                    title="아래로"
                  >▼</button>
                </div>

                {/* 이름 + 삭제 */}
                <div style={attrEditStyles.mainCol}>
                  <div style={attrEditStyles.topRow}>
                    <input
                      value={def.label}
                      onChange={(e) => updateDef(def.key, { label: e.target.value.slice(0, 12) })}
                      placeholder="항목 이름"
                      style={{ ...attrEditStyles.labelInput, flex: 1 }}
                    />
                    <button
                      onClick={() => requestRemoveDef(def.key)}
                      style={attrEditStyles.removeBtn}
                      title="이 항목 삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <div style={attrEditStyles.rangeRow}>
                    <div style={attrEditStyles.rangeCol}>
                      <div style={attrEditStyles.rangeLabel}>1점 기준값</div>
                      <input
                        type="number"
                        step="any"
                        value={def.min1}
                        onChange={(e) => updateDef(def.key, { min1: parseFloat(e.target.value) || 0 })}
                        style={attrEditStyles.numInput}
                      />
                    </div>
                    <div style={attrEditStyles.rangeArrow}>→</div>
                    <div style={attrEditStyles.rangeCol}>
                      <div style={attrEditStyles.rangeLabel}>20점 기준값</div>
                      <input
                        type="number"
                        step="any"
                        value={def.min20}
                        onChange={(e) => updateDef(def.key, { min20: parseFloat(e.target.value) || 0 })}
                        style={attrEditStyles.numInput}
                      />
                    </div>
                    <div style={attrEditStyles.rangeCol}>
                      <div style={attrEditStyles.rangeLabel}>단위</div>
                      <input
                        value={def.unit}
                        onChange={(e) => updateDef(def.key, { unit: e.target.value.slice(0, 12) })}
                        placeholder="초/m/점수"
                        style={{ ...attrEditStyles.numInput, textAlign: 'left' }}
                      />
                    </div>
                    <label style={attrEditStyles.invertLabel}>
                      <input
                        type="checkbox"
                        checked={def.lowerIsBetter || false}
                        onChange={(e) => updateDef(def.key, { lowerIsBetter: e.target.checked })}
                        style={{ accentColor: '#fbbf24' }}
                      />
                      <span>낮을수록<br />좋음</span>
                    </label>
                  </div>

                  <div style={attrEditStyles.preview}>
                    예: <strong>1점</strong>={def.min1}{def.unit && ` ${def.unit}`}
                    {' · '}
                    <strong>10점</strong>={((def.min1 + def.min20) / 2).toFixed(Math.abs(def.min20 - def.min1) < 2 ? 2 : 1)}{def.unit && ` ${def.unit}`}
                    {' · '}
                    <strong>20점</strong>={def.min20}{def.unit && ` ${def.unit}`}
                    {def.lowerIsBetter && <span style={{ color: '#fbbf24', marginLeft: 6 }}>(낮을수록 고득점)</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
            <button onClick={addDef} disabled={defs.length >= 8}
              style={{ ...attrEditStyles.addBtn, opacity: defs.length >= 8 ? 0.4 : 1, cursor: defs.length >= 8 ? 'not-allowed' : 'pointer' }}>
              <Plus size={14} /> 항목 추가 {defs.length >= 8 ? '(최대 8개)' : `(${defs.length}/8)`}
            </button>
            <button onClick={requestResetToDefaults} style={attrEditStyles.resetBtn}>
              기본값으로 되돌리기
            </button>
          </div>
        </div>

        <div style={modalStyles.footer}>
          <button style={modalStyles.cancelBtn} onClick={onClose}>취소</button>
          <button
            style={{ ...modalStyles.applyBtn, background: '#22c55e', color: '#0f172a' }}
            onClick={handleSaveChanges}
          >
            적용
          </button>
        </div>

        {/* v13: 중첩 모달들 (이 AttributeEditorModal 위에 떠야 해서 z-index를 더 크게) */}
        {removeConfirmKey && (() => {
          const target = defs.find((d) => d.key === removeConfirmKey);
          return (
            <ConfirmModal
              title="능력치 항목 삭제"
              message={<>'<strong style={{ color: '#fca5a5' }}>{target?.label}</strong>' 항목을 삭제할까요?<br />모든 선수의 이 항목 데이터도 함께 제거됩니다.</>}
              confirmLabel="삭제"
              confirmColor="#ef4444"
              onConfirm={confirmRemoveDef}
              onCancel={() => setRemoveConfirmKey(null)}
              zOffset={10}
            />
          );
        })()}

        {resetConfirm && (
          <ConfirmModal
            title="기본값으로 되돌리기"
            message={<>능력치 항목을 <strong style={{ color: '#fde047' }}>기본 6개</strong>(속도/체력/슈팅/드리블/패스/수비)로 되돌릴까요?<br />현재 추가/수정한 항목들은 사라져요.</>}
            confirmLabel="되돌리기"
            confirmColor="#f59e0b"
            onConfirm={confirmResetToDefaults}
            onCancel={() => setResetConfirm(false)}
            zOffset={10}
          />
        )}

        {alertMsg && (
          <ConfirmModal
            title="알림"
            message={alertMsg}
            confirmLabel="확인"
            confirmColor="#3b82f6"
            onConfirm={() => setAlertMsg(null)}
            onCancel={null}
            zOffset={10}
          />
        )}
      </div>
    </div>
  );
};

// v14: 전술/드릴을 라이브러리에 저장할 때 뜨는 모달
const SaveTacticModal = ({ onSave, onCancel, stats, isDrill = false, initialName = '', initialCategory, libraryTactics = [], libraryDrills = [] }) => {
  // v31: 저장 타입을 모달에서 직접 선택
  const [saveType, setSaveType] = React.useState('tactic'); // 'tactic' | 'drill'
  const categories = saveType === 'drill' ? DRILL_CATEGORIES : TACTIC_CATEGORIES;
  const defaultCat = initialCategory || (saveType === 'drill' ? 'technical' : 'match');
  const [name, setName] = React.useState(initialName);
  const [category, setCategory] = React.useState(defaultCat);
  // v32: 중복 이름 덮어쓰기 확인
  const [overwriteConfirm, setOverwriteConfirm] = React.useState(false);
  const ref = React.useRef(null);

  React.useEffect(() => {
    const t = setTimeout(() => ref.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  const handleTypeChange = (type) => {
    setSaveType(type);
    setCategory(type === 'drill' ? 'technical' : 'match');
  };

  const doSave = () => {
    onSave({ name: name.trim(), category, type: saveType });
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    // 같은 타입+같은 이름 중복 체크
    const list = saveType === 'drill' ? libraryDrills : libraryTactics;
    const duplicate = list.find((e) => e.name.trim() === trimmed);
    if (duplicate) {
      setOverwriteConfirm(true);
      return;
    }
    doSave();
  };

  return (
    <div style={modalStyles.backdrop} onPointerDown={overwriteConfirm ? undefined : onCancel}>
      <div style={{ ...modalStyles.modal, maxWidth: 420 }} onPointerDown={(e) => e.stopPropagation()}>

        {/* 덮어쓰기 확인 화면 */}
        {overwriteConfirm ? (
          <>
            <div style={modalStyles.header}>
              <div>
                <div style={modalStyles.title}>이미 같은 이름이 있어요</div>
                <div style={modalStyles.subtitle}>덮어쓰시겠습니까?</div>
              </div>
            </div>
            <div style={modalStyles.body}>
              <div style={{ padding: '16px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, lineHeight: 1.7 }}>
                <div style={{ fontSize: 13, color: '#fca5a5', fontWeight: 700, marginBottom: 6 }}>
                  ⚠️ "{name.trim()}"
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {saveType === 'drill' ? '훈련 드릴' : '전술'} 라이브러리에 같은 이름으로 저장된 카드가 있어요.<br />
                  기존 카드를 <strong style={{ color: '#fca5a5' }}>삭제하고 새로 저장</strong>할까요?
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 8 }}>
                💡 취소 후 다른 이름으로 저장하면 두 카드를 모두 보관할 수 있어요
              </div>
            </div>
            <div style={modalStyles.footer}>
              <button style={modalStyles.cancelBtn} onClick={() => setOverwriteConfirm(false)}>취소</button>
              <button
                style={{ ...modalStyles.applyBtn, background: '#ef4444', color: '#fff' }}
                onClick={doSave}
              >
                덮어쓰기
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={modalStyles.header}>
              <div>
                <div style={modalStyles.title}>라이브러리에 저장</div>
                <div style={modalStyles.subtitle}>현재 보드를 이름 붙여 보관</div>
              </div>
              <button style={modalStyles.closeBtn} onClick={onCancel}>
                <X size={16} />
              </button>
            </div>
            <div style={modalStyles.body}>
              {/* 저장 타입 선택 */}
              <div>
                <div style={libStyles.label}>저장 형태</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
                  {[
                    { key: 'tactic', emoji: '📋', label: '전술 카드', desc: '경기 전술 / 세트피스' },
                    { key: 'drill',  emoji: '🏃', label: '훈련 드릴', desc: '훈련 세션 / 드릴' },
                  ].map(({ key, emoji, label, desc }) => (
                    <button
                      key={key}
                      onClick={() => handleTypeChange(key)}
                      style={{
                        padding: '10px 12px',
                        background: saveType === key ? 'rgba(34,197,94,0.15)' : 'rgba(15,23,42,0.6)',
                        border: `2px solid ${saveType === key ? '#22c55e' : 'rgba(148,163,184,0.2)'}`,
                        borderRadius: 8,
                        color: saveType === key ? '#4ade80' : '#94a3b8',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ fontSize: 18, marginBottom: 3 }}>{emoji}</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: saveType === key ? '#4ade80' : '#cbd5e1' }}>{label}</div>
                      <div style={{ fontSize: 10, opacity: 0.7, marginTop: 2 }}>{desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={libStyles.label}>{saveType === 'drill' ? '드릴 이름' : '전술 이름'}</div>
                <input
                  ref={ref}
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 40))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                    if (e.key === 'Escape') onCancel();
                  }}
                  placeholder={saveType === 'drill' ? '예: 1v1 압박 수비 드릴' : '예: vs A팀 4-3-3 압박'}
                  style={libStyles.input}
                />
              </div>

              <div>
                <div style={libStyles.label}>카테고리</div>
                <div style={libStyles.catGrid}>
                  {categories.map((c) => (
                    <button
                      key={c.key}
                      onClick={() => setCategory(c.key)}
                      style={{
                        ...libStyles.catBtn,
                        ...(category === c.key ? {
                          background: c.color,
                          color: '#0f172a',
                          borderColor: c.color,
                          boxShadow: `0 3px 10px ${c.color}44`,
                        } : {}),
                      }}
                    >
                      <span style={{ fontSize: 16 }}>{c.emoji}</span>
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={libStyles.metaInfo}>
                📊 저장될 내용: 컷 <strong>{stats.cuts}개</strong> · 선수 <strong>{stats.players}명</strong>
              </div>
            </div>
            <div style={modalStyles.footer}>
              <button style={modalStyles.cancelBtn} onClick={onCancel}>취소</button>
              <button
                style={{
                  ...modalStyles.applyBtn,
                  background: name.trim() ? '#22c55e' : 'rgba(34,197,94,0.3)',
                  color: '#0f172a',
                  cursor: name.trim() ? 'pointer' : 'not-allowed',
                }}
                onClick={handleSave}
                disabled={!name.trim()}
              >
                <Save size={14} /> 저장
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// v14: 라이브러리 뷰
const LibraryView = ({ libraryTactics, onLoadTactic, onDeleteTactic, onRenameTactic, libraryDrills = [], onLoadDrill, onDeleteDrill, onRenameDrill }) => {
  const [filterCat, setFilterCat] = React.useState('ALL');
  const [searchQ, setSearchQ] = React.useState('');
  const [deleteConfirm, setDeleteConfirm] = React.useState(null);
  const [renaming, setRenaming] = React.useState(null);
  // v15: 서브탭 (전술 / 훈련)
  const [subTab, setSubTab] = React.useState('tactics');
  // v17 개선 4: 열기 전 확인 모달
  const [openConfirm, setOpenConfirm] = React.useState(null); // { entry, isDrill }

  const currentCategories = subTab === 'tactics' ? TACTIC_CATEGORIES : DRILL_CATEGORIES;
  const currentItems = subTab === 'tactics' ? libraryTactics : libraryDrills;

  const filtered = currentItems
    .filter((t) => (filterCat === 'ALL' ? true : t.category === filterCat))
    .filter((t) => {
      if (!searchQ.trim()) return true;
      const q = searchQ.toLowerCase();
      return t.name.toLowerCase().includes(q);
    })
    .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));

  const catCounts = React.useMemo(() => {
    const counts = { ALL: currentItems.length };
    currentCategories.forEach((c) => {
      counts[c.key] = currentItems.filter((t) => t.category === c.key).length;
    });
    return counts;
  }, [currentItems, currentCategories]);

  return (
    <div style={libStyles.container}>
      <div style={libStyles.header}>
        <div>
          <div style={libStyles.title}>📚 라이브러리</div>
          <div style={libStyles.subtitle}>저장된 전술 · 훈련 드릴</div>
        </div>
        <div style={libStyles.stats}>
          <div style={libStyles.statItem}>
            <div style={libStyles.statValue}>{libraryTactics.length}</div>
            <div style={libStyles.statLabel}>전술</div>
          </div>
          <div style={libStyles.statItem}>
            <div style={libStyles.statValue}>{libraryDrills.length}</div>
            <div style={libStyles.statLabel}>드릴</div>
          </div>
        </div>
      </div>

      {/* 서브 탭: 전술 / 훈련 */}
      <div style={libStyles.subTabs}>
        <button
          onClick={() => { setSubTab('tactics'); setFilterCat('ALL'); }}
          style={{ ...libStyles.subTab, ...(subTab === 'tactics' ? libStyles.subTabActive : {}), background: 'transparent', cursor: 'pointer' }}
        >
          <LayoutGrid size={14} /> 전술
          <span style={libStyles.subTabCount}>{libraryTactics.length}</span>
        </button>
        <button
          onClick={() => { setSubTab('drills'); setFilterCat('ALL'); }}
          style={{ ...libStyles.subTab, ...(subTab === 'drills' ? libStyles.subTabActive : {}), background: 'transparent', cursor: 'pointer' }}
        >
          <ClipboardList size={14} /> 훈련
          <span style={libStyles.subTabCount}>{libraryDrills.length}</span>
        </button>
      </div>

      {/* 공통: 필터/검색 (전술·훈련 모두 표시) */}
      <div style={libStyles.controls}>
        <div style={libStyles.filterTabs}>
          <button
            onClick={() => setFilterCat('ALL')}
            style={{ ...libStyles.filterTab, ...(filterCat === 'ALL' ? libStyles.filterTabActive : {}) }}
          >
            전체 <span style={libStyles.filterCount}>{catCounts.ALL}</span>
          </button>
          {currentCategories.map((c) => (
            <button
              key={c.key}
              onClick={() => setFilterCat(c.key)}
              style={{
                ...libStyles.filterTab,
                ...(filterCat === c.key ? {
                  background: `${c.color}22`,
                  borderColor: c.color,
                  color: c.color,
                } : {}),
              }}
            >
              <span>{c.emoji}</span> {c.label} <span style={libStyles.filterCount}>{catCounts[c.key] || 0}</span>
            </button>
          ))}
        </div>
        <div style={libStyles.searchBox}>
          <Search size={14} style={{ color: '#64748b' }} />
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="이름 검색"
            style={libStyles.searchInput}
          />
        </div>
      </div>

      {/* 전술 탭 */}
      {subTab === 'tactics' && (
        filtered.length === 0 ? (
          <div style={libStyles.empty}>
            {libraryTactics.length === 0 ? (
              <>
                <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>저장된 전술이 없어요</div>
                <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>
                  전술·훈련 탭에서 <strong style={{ color: '#4ade80' }}>"라이브러리에 저장"</strong> 버튼을 눌러<br />
                  전술 카드로 보관해보세요
                </div>
              </>
            ) : (
              <div style={{ color: '#94a3b8' }}>검색 조건에 맞는 전술이 없어요</div>
            )}
          </div>
        ) : (
          <div style={libStyles.grid}>
            {filtered.map((tactic) => (
              <LibraryTacticCard
                key={tactic.id}
                tactic={tactic}
                categories={TACTIC_CATEGORIES}
                onLoad={() => setOpenConfirm({ entry: tactic, isDrill: false })}
                onRename={() => setRenaming({ id: tactic.id, name: tactic.name, category: tactic.category })}
                onDelete={() => setDeleteConfirm(tactic)}
              />
            ))}
          </div>
        )
      )}

      {/* 훈련 탭 */}
      {subTab === 'drills' && (
        filtered.length === 0 ? (
          <div style={libStyles.empty}>
            {libraryDrills.length === 0 ? (
              <>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🏃</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>저장된 드릴이 없어요</div>
                <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>
                  전술·훈련 탭에서 <strong style={{ color: '#4ade80' }}>"라이브러리에 저장"</strong> 버튼을 눌러<br />
                  훈련 드릴로 보관해보세요
                </div>
              </>
            ) : (
              <div style={{ color: '#94a3b8' }}>검색 조건에 맞는 드릴이 없어요</div>
            )}
          </div>
        ) : (
          <div style={libStyles.grid}>
            {filtered.map((drill) => (
              <LibraryTacticCard
                key={drill.id}
                tactic={drill}
                categories={DRILL_CATEGORIES}
                onLoad={() => setOpenConfirm({ entry: drill, isDrill: true })}
                onRename={() => setRenaming({ id: drill.id, name: drill.name, category: drill.category, isDrill: true })}
                onDelete={() => setDeleteConfirm({ ...drill, isDrill: true })}
              />
            ))}
          </div>
        )
      )}

      {/* 삭제 확인 모달 */}
      {deleteConfirm && (
        <ConfirmModal
          title={deleteConfirm.isDrill ? '드릴 삭제' : '전술 삭제'}
          message={<>'<strong style={{ color: '#fca5a5' }}>{deleteConfirm.name}</strong>'을 라이브러리에서 삭제할까요?<br />이 작업은 되돌릴 수 없어요.</>}
          confirmLabel="삭제"
          confirmColor="#ef4444"
          onConfirm={() => {
            if (deleteConfirm.isDrill) onDeleteDrill?.(deleteConfirm.id);
            else onDeleteTactic(deleteConfirm.id);
            setDeleteConfirm(null);
          }}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {/* 이름 변경 모달 */}
      {renaming && (
        <RenameTacticModal
          initialName={renaming.name}
          initialCategory={renaming.category}
          isDrill={renaming.isDrill}
          onSave={(newName, newCat) => {
            if (renaming.isDrill) onRenameDrill?.(renaming.id, newName, newCat);
            else onRenameTactic(renaming.id, newName, newCat);
            setRenaming(null);
          }}
          onCancel={() => setRenaming(null)}
        />
      )}

      {/* v17 개선 4: 열기 확인 모달 */}
      {openConfirm && (
        <ConfirmModal
          title={`${openConfirm.isDrill ? '드릴' : '전술'} 불러오기`}
          message={
            <div style={{ lineHeight: 1.7 }}>
              <div><strong style={{ color: '#fde047' }}>"{openConfirm.entry.name}"</strong>을 열까요?</div>
              <div style={{ marginTop: 8, fontSize: 12, color: '#fca5a5' }}>
                ⚠️ 해당 파일을 열면 <strong>전술 및 훈련 탭의 내용이 사라집니다.</strong>
              </div>
              <div style={{ marginTop: 4, fontSize: 11, color: '#94a3b8' }}>
                💡 현재 작업 내용은 먼저 라이브러리에 저장해두세요
              </div>
            </div>
          }
          confirmLabel="열기"
          confirmColor="#22c55e"
          onConfirm={() => {
            if (openConfirm.isDrill) onLoadDrill?.(openConfirm.entry);
            else onLoadTactic(openConfirm.entry);
            setOpenConfirm(null);
          }}
          onCancel={() => setOpenConfirm(null)}
        />
      )}
    </div>
  );
};

// v14: 이름 변경 모달
const RenameTacticModal = ({ initialName, initialCategory, onSave, onCancel, isDrill = false }) => {
  const categories = isDrill ? DRILL_CATEGORIES : TACTIC_CATEGORIES;
  const [name, setName] = React.useState(initialName);
  const [category, setCategory] = React.useState(initialCategory);
  const ref = React.useRef(null);

  React.useEffect(() => {
    const t = setTimeout(() => { ref.current?.focus(); ref.current?.select(); }, 50);
    return () => clearTimeout(t);
  }, []);

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed, category);
  };

  return (
    <div style={modalStyles.backdrop} onPointerDown={onCancel}>
      <div style={{ ...modalStyles.modal, maxWidth: 420 }} onPointerDown={(e) => e.stopPropagation()}>
        <div style={modalStyles.header}>
          <div>
            <div style={modalStyles.title}>전술 정보 편집</div>
          </div>
          <button style={modalStyles.closeBtn} onClick={onCancel}>
            <X size={16} />
          </button>
        </div>
        <div style={modalStyles.body}>
          <div>
            <div style={libStyles.label}>전술 이름</div>
            <input
              ref={ref}
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 40))}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') onCancel(); }}
              style={libStyles.input}
            />
          </div>
          <div>
            <div style={libStyles.label}>카테고리</div>
            <div style={libStyles.catGrid}>
              {categories.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setCategory(c.key)}
                  style={{
                    ...libStyles.catBtn,
                    ...(category === c.key ? {
                      background: c.color,
                      color: '#0f172a',
                      borderColor: c.color,
                    } : {}),
                  }}
                >
                  <span style={{ fontSize: 16 }}>{c.emoji}</span>
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div style={modalStyles.footer}>
          <button style={modalStyles.cancelBtn} onClick={onCancel}>취소</button>
          <button
            style={{ ...modalStyles.applyBtn, background: '#22c55e', color: '#0f172a' }}
            onClick={handleSave}
            disabled={!name.trim()}
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
};

// v14: 라이브러리 카드 (전술/드릴 공용)
const LibraryTacticCard = ({ tactic, onLoad, onRename, onDelete, categories = TACTIC_CATEGORIES }) => {
  const cat = categories.find((c) => c.key === tactic.category) || categories[categories.length - 1];
  const cutCount = tactic.snapshot?.cuts?.length || 0;
  const firstCut = tactic.snapshot?.cuts?.[0] || {};
  const playerCount = Object.keys(firstCut.players || {}).length;

  // 저장 날짜 포맷
  const formatDate = (iso) => {
    const d = new Date(iso);
    const now = new Date();
    const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return '오늘';
    if (diffDays === 1) return '어제';
    if (diffDays < 7) return `${diffDays}일 전`;
    return d.toLocaleDateString('ko-KR', { year: '2-digit', month: '2-digit', day: '2-digit' });
  };

  return (
    <div style={libStyles.card}>
      {/* 카테고리 액센트 */}
      <div style={{ ...libStyles.cardAccent, background: cat.color }} />

      {/* 썸네일 */}
      <div style={libStyles.thumbnail}>
        <TacticThumbnail snapshot={tactic.snapshot} />
      </div>

      {/* 정보 */}
      <div style={libStyles.cardBody}>
        <div style={libStyles.cardHeader}>
          <div style={{ ...libStyles.cardCatBadge, background: `${cat.color}22`, color: cat.color }}>
            {cat.emoji} {cat.label}
          </div>
          <div style={libStyles.cardDate}>{formatDate(tactic.savedAt)}</div>
        </div>
        <div style={libStyles.cardName}>{tactic.name}</div>
        <div style={libStyles.cardMeta}>
          컷 {cutCount}개 · 선수 {playerCount}명
        </div>

        {/* 액션 버튼 */}
        <div style={libStyles.cardActions}>
          <button style={{ ...libStyles.cardActionBtn, background: cat.color, color: '#0f172a' }} onClick={onLoad}>
            <FolderOpen size={12} /> 열기
          </button>
          <button style={libStyles.cardActionBtnSmall} onClick={onRename} title="이름 변경">
            <Edit3 size={12} />
          </button>
          <button style={{ ...libStyles.cardActionBtnSmall, color: '#fca5a5' }} onClick={onDelete} title="삭제">
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </div>
  );
};

// v14: 전술 썸네일 (미니 필드 렌더)
const TacticThumbnail = ({ snapshot }) => {
  const firstCut = snapshot?.cuts?.[0] || {};
  const bg = snapshot?.bgColor || '#2f8f4e';
  const W = 200;
  const H = 140;
  const scaleX = W / 560;
  const scaleY = H / 420;

  const players = Object.values(firstCut.players || {});
  const balls = Object.values(firstCut.balls || {});
  const teams = snapshot?.teams || {};

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={{ display: 'block', borderRadius: '10px 10px 0 0' }}>
      {/* 배경 */}
      <rect x={0} y={0} width={W} height={H} fill={bg} />
      {/* 필드 라인 (단순화) */}
      <rect x={3} y={3} width={W - 6} height={H - 6} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="1" />
      <line x1={W / 2} y1={3} x2={W / 2} y2={H - 3} stroke="rgba(255,255,255,0.8)" strokeWidth="1" />
      <circle cx={W / 2} cy={H / 2} r={14} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="1" />
      {/* 페널티박스 간략 */}
      <rect x={3} y={H * 0.3} width={W * 0.12} height={H * 0.4} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="0.8" />
      <rect x={W - 3 - W * 0.12} y={H * 0.3} width={W * 0.12} height={H * 0.4} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="0.8" />

      {/* 선수들 (간단한 원) */}
      {players.map((p) => {
        const team = teams[p.team] || { stripe1: '#ef4444' };
        return (
          <circle
            key={p.id}
            cx={p.x * scaleX}
            cy={p.y * scaleY}
            r={3.5}
            fill={team.stripe1}
            stroke="rgba(255,255,255,0.8)"
            strokeWidth="0.6"
          />
        );
      })}
      {/* 공 */}
      {balls.map((b) => (
        <circle key={b.id} cx={b.x * scaleX} cy={b.y * scaleY} r={2} fill="#ffffff" stroke="#000" strokeWidth="0.4" />
      ))}
    </svg>
  );
};

// ─────────────────────────────────────────────
// v28: ThreeDView — PWA/앱 단계에서 본격 구현 예정
// ─────────────────────────────────────────────
const ThreeDView = ({ onBackTo2D }) => (
  <div style={{
    position: 'relative',
    width: '100%',
    maxWidth: 900,
    aspectRatio: `${FIELD_W}/${FIELD_H}`,
    borderRadius: 12,
    overflow: 'hidden',
    boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
    background: 'linear-gradient(135deg, #0a1628 0%, #0d2137 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }}>
    {/* 배경 필드 라인 (장식) */}
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.06 }} viewBox="0 0 560 420">
      <rect x="10" y="10" width="540" height="400" fill="none" stroke="white" strokeWidth="2"/>
      <line x1="280" y1="10" x2="280" y2="410" stroke="white" strokeWidth="2"/>
      <circle cx="280" cy="210" r="55" fill="none" stroke="white" strokeWidth="2"/>
      <rect x="10" y="126" width="88" height="168" fill="none" stroke="white" strokeWidth="1.5"/>
      <rect x="462" y="126" width="88" height="168" fill="none" stroke="white" strokeWidth="1.5"/>
    </svg>

    <div style={{ textAlign: 'center', position: 'relative', zIndex: 1, padding: '0 40px' }}>
      <div style={{ fontSize: 52, marginBottom: 16 }}>🏟️</div>
      <div style={{
        fontSize: 22, fontWeight: 900, color: '#f1f5f9',
        fontFamily: "'Bebas Neue', Impact, sans-serif",
        letterSpacing: 2, marginBottom: 8,
      }}>
        3D 시각화
      </div>
      <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.7, marginBottom: 20 }}>
        현장감 있는 3D 뷰는 <strong style={{ color: '#cbd5e1' }}>PWA / 앱 출시 단계</strong>에서<br/>
        Three.js 기반으로 본격 구현될 예정이에요.<br/>
        지금은 2D에서 모든 기능을 완성하는 중이에요.
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 20 }}>
        {['⚽ 선수 캐릭터', '🏟️ 실제 경기장', '🎥 자유 카메라', '▶ 애니메이션'].map(item => (
          <div key={item} style={{
            padding: '5px 12px',
            background: 'rgba(99,102,241,0.15)',
            border: '1px solid rgba(99,102,241,0.35)',
            borderRadius: 20,
            fontSize: 11,
            color: '#a5b4fc',
            fontWeight: 700,
          }}>{item}</div>
        ))}
      </div>
      <button
        onClick={onBackTo2D}
        style={{
          padding: '10px 24px',
          background: 'linear-gradient(135deg, #22c55e, #16a34a)',
          border: 'none',
          borderRadius: 8,
          color: 'white',
          fontSize: 13,
          fontWeight: 800,
          cursor: 'pointer',
          boxShadow: '0 4px 14px rgba(34,197,94,0.3)',
        }}
      >
        ← 2D 전술판으로 돌아가기
      </button>
    </div>
  </div>
);

const ColorDot = ({ color, onChange, title }) => (
  <label style={{ ...styles.colorDot, background: color }} title={title}>
    <input type="color" value={color} onChange={(e) => onChange(e.target.value)} style={{ opacity: 0, width: 0, height: 0 }} />
  </label>
);

const MiniJersey = ({ team, teamKey }) => {
  const clipId = `miniClip-${teamKey}`;
  const shape = "M 3 2 L 23 2 L 25 6 L 22 8 L 22 28 L 4 28 L 4 8 L 1 6 Z";
  return (
    <svg width="26" height="30" viewBox="0 0 26 30">
      <defs>
        <clipPath id={clipId}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path d={shape} fill={team.stripe1} stroke="#000" strokeWidth="0.5" />
      <g clipPath={`url(#${clipId})`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={3 + i * 4} y={2} width={4} height={26} fill={i % 2 === 0 ? team.stripe1 : team.stripe2} />
        ))}
      </g>
      <text x="13" y="19" textAnchor="middle" fontSize="10" fontWeight="900" fill={team.text}>9</text>
    </svg>
  );
};

const ToolBtn = ({ active, onClick, icon, label }) => (
  <button onClick={onClick} style={{ ...styles.toolBtn, ...(active ? styles.toolBtnActive : {}) }}>
    {icon}
    <span>{label}</span>
  </button>
);

const TextEditorOverlay = ({ x, y, fieldSize, svgRef, color, onConfirm, onCancel }) => {
  const [val, setVal] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => { ref.current?.focus(); }, 0);
    return () => clearTimeout(t);
  }, []);

  const screenPos = (() => {
    const svg = svgRef.current;
    if (!svg) return { left: 0, top: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = rect.width / fieldSize.w;
    const scaleY = rect.height / fieldSize.h;
    return { left: x * scaleX, top: y * scaleY };
  })();

  return (
    <div style={{ position: 'absolute', left: screenPos.left, top: screenPos.top, transform: 'translate(-50%, -50%)', zIndex: 10 }}>
      <input
        ref={ref}
        value={val}
        onChange={(e) => setVal(e.target.value.slice(0, 30))}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') onConfirm(val);
          if (e.key === 'Escape') onCancel();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onBlur={() => onConfirm(val)}
        placeholder="입력 후 Enter"
        style={{
          padding: '5px 9px',
          borderRadius: 6,
          border: `2px solid ${color || '#fde047'}`,
          background: 'rgba(15,23,42,0.95)',
          color: '#fff',
          fontSize: 13,
          fontFamily: 'system-ui',
          outline: 'none',
          minWidth: 150,
          boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
        }}
      />
    </div>
  );
};

// ---------- 스타일 ----------
const styles = {
  app: { display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#e2e8f0', fontFamily: "'Inter', system-ui, sans-serif" },

  // v11: 상단 네비게이션
  topNav: {
    display: 'flex',
    alignItems: 'center',
    gap: 20,
    padding: '10px 20px',
    background: 'rgba(15,23,42,0.95)',
    borderBottom: '1px solid rgba(148,163,184,0.15)',
    backdropFilter: 'blur(10px)',
    position: 'sticky',
    top: 0,
    zIndex: 50,
    flexShrink: 0,
  },
  navBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    paddingRight: 16,
    borderRight: '1px solid rgba(148,163,184,0.15)',
    minWidth: 180,
  },
  navBrandMark: {
    fontSize: 22,
    width: 36,
    height: 36,
    borderRadius: 10,
    background: 'linear-gradient(135deg, #22c55e, #15803d)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 3px 10px rgba(34,197,94,0.3)',
  },
  navTeamName: {
    fontSize: 14,
    fontWeight: 800,
    color: '#f1f5f9',
    letterSpacing: 0.3,
    lineHeight: 1.2,
  },
  navSeason: {
    fontSize: 10,
    color: '#94a3b8',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 1,
  },
  navTabs: {
    display: 'flex',
    gap: 4,
    flex: 1,
  },
  navTab: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 14px',
    background: 'transparent',
    border: '1px solid transparent',
    borderRadius: 8,
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: 700,
    cursor: 'pointer',
    position: 'relative',
    transition: 'all 0.15s',
  },
  navTabActive: {
    background: 'linear-gradient(135deg, rgba(34,197,94,0.15), rgba(34,197,94,0.05))',
    border: '1px solid rgba(34,197,94,0.4)',
    color: '#4ade80',
    boxShadow: '0 2px 8px rgba(34,197,94,0.2)',
  },
  navTabDisabled: {
    opacity: 0.45,
    cursor: 'not-allowed',
  },
  navTabBadge: {
    marginLeft: 2,
    fontSize: 10,
    background: 'rgba(99,102,241,0.25)',
    color: '#a5b4fc',
    padding: '1px 6px',
    borderRadius: 8,
    fontWeight: 800,
    fontFamily: 'monospace',
  },
  navTabSoon: {
    marginLeft: 2,
    fontSize: 9,
    background: 'rgba(148,163,184,0.15)',
    color: '#94a3b8',
    padding: '1px 5px',
    borderRadius: 6,
    fontWeight: 700,
  },
  navActions: {
    display: 'flex',
    gap: 6,
  },
  navMiniBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '6px 12px',
    background: 'rgba(30,41,59,0.7)',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 7,
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.15s',
    letterSpacing: 0.3,
  },

  // v11: 준비 중 화면
  comingSoon: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  comingSoonCard: {
    background: 'rgba(15,23,42,0.6)',
    border: '1px solid rgba(148,163,184,0.15)',
    borderRadius: 20,
    padding: '50px 60px',
    textAlign: 'center',
    maxWidth: 420,
    boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
  },
  comingSoonIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  comingSoonTitle: {
    fontSize: 28,
    fontWeight: 900,
    color: '#f1f5f9',
    marginBottom: 10,
    letterSpacing: 1,
    fontFamily: "'Bebas Neue', Impact, sans-serif",
  },
  comingSoonDesc: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 1.6,
    marginBottom: 20,
  },
  comingSoonBadge: {
    display: 'inline-block',
    padding: '6px 14px',
    background: 'rgba(34,197,94,0.12)',
    border: '1px solid rgba(34,197,94,0.4)',
    color: '#4ade80',
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 0.5,
  },

  sidebar: { width: 320, maxHeight: 'calc(100vh - 58px)', overflowY: 'auto', background: 'rgba(15,23,42,0.85)', borderRight: '1px solid rgba(148,163,184,0.12)', padding: '20px 18px 40px', backdropFilter: 'blur(10px)' },
  brand: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid rgba(148,163,184,0.12)' },
  brandMark: { fontSize: 28, width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #22c55e, #15803d)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(34,197,94,0.3)' },
  brandTitle: { fontSize: 18, fontWeight: 900, letterSpacing: 2, color: '#f1f5f9' },
  brandSub: { fontSize: 10, color: '#94a3b8', letterSpacing: 1.5, textTransform: 'uppercase' },
  undoBtn: { width: '100%', padding: '8px 12px', marginBottom: 6, background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.4)', color: '#a5b4fc', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.15s' },
  // v17 개선 2: 전체 삭제 버튼
  clearBoardBtn: { width: '100%', padding: '7px 12px', marginBottom: 18, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, transition: 'all 0.15s' },

  // v10: 저장/불러오기
  saveLoadRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 6,
    marginBottom: 8,
  },
  saveBtn: {
    padding: '9px 10px',
    background: 'linear-gradient(135deg, #22c55e, #16a34a)',
    border: 'none',
    borderRadius: 8,
    color: 'white',
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: 0.3,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    boxShadow: '0 3px 10px rgba(34,197,94,0.25)',
    transition: 'all 0.15s',
  },
  loadBtn: {
    padding: '9px 10px',
    background: 'rgba(59,130,246,0.15)',
    border: '1px solid rgba(59,130,246,0.5)',
    borderRadius: 8,
    color: '#93c5fd',
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: 0.3,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    transition: 'all 0.15s',
  },

  // 토스트
  toast: {
    position: 'fixed',
    bottom: 30,
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '10px 20px',
    borderRadius: 10,
    fontSize: 13,
    fontWeight: 700,
    boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
    zIndex: 200,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    letterSpacing: 0.3,
    maxWidth: '80vw',
  },
  toastSuccess: {
    background: 'linear-gradient(135deg, #22c55e, #16a34a)',
    color: 'white',
    border: '1px solid rgba(255,255,255,0.2)',
  },
  toastError: {
    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
    color: 'white',
    border: '1px solid rgba(255,255,255,0.2)',
  },
  undoBadge: { marginLeft: 'auto', fontSize: 10, background: 'rgba(99,102,241,0.25)', padding: '2px 6px', borderRadius: 4, fontFamily: 'monospace' },
  pathBadge: {
    marginTop: -10,
    marginBottom: 18,
    padding: '6px 10px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: 8,
    fontSize: 11,
    color: '#e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pathBadgeBtn: {
    background: 'transparent',
    border: '1px solid rgba(255,255,255,0.3)',
    color: '#cbd5e1',
    borderRadius: 4,
    padding: '2px 6px',
    fontSize: 10,
    cursor: 'pointer',
    fontWeight: 600,
  },
  section: { marginBottom: 18 },
  sectionTitle: { fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: '#64748b', marginBottom: 10 },
  sectionBody: { display: 'flex', flexDirection: 'column', gap: 8 },
  cutList: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  cutChip: { display: 'flex', alignItems: 'center', background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(148,163,184,0.15)', borderRadius: 8, overflow: 'hidden' },
  cutChipActive: { background: 'linear-gradient(135deg, #22c55e, #16a34a)', borderColor: '#22c55e', boxShadow: '0 2px 8px rgba(34,197,94,0.4)' },
  cutChipBtn: { padding: '5px 10px', background: 'transparent', border: 'none', color: 'inherit', fontSize: 12, fontWeight: 700, cursor: 'pointer', minWidth: 24 },
  cutAction: { padding: '5px 5px', background: 'rgba(0,0,0,0.2)', border: 'none', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center' },
  addCutBtn: { padding: '5px 10px', background: 'rgba(34,197,94,0.1)', border: '1px dashed rgba(34,197,94,0.5)', color: '#22c55e', fontSize: 11, fontWeight: 600, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 },
  hint: { fontSize: 10, color: '#64748b', marginTop: 4, lineHeight: 1.4 },

  formationGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 },
  formationBtn: {
    padding: '8px 10px',
    background: 'linear-gradient(135deg, rgba(34,197,94,0.08), rgba(34,197,94,0.02))',
    border: '1px solid rgba(34,197,94,0.3)',
    borderRadius: 8,
    color: '#e2e8f0',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.15s',
  },
  formationLabel: {
    fontSize: 13,
    fontWeight: 900,
    color: '#4ade80',
    letterSpacing: 0.5,
    fontFamily: "'Bebas Neue', Impact, sans-serif",
  },
  formationDesc: { fontSize: 9, color: '#94a3b8', marginTop: 2 },

  // v21: 팀 유니폼 섹션 레이아웃
  teamBlock: {
    marginBottom: 10,
    padding: '8px 10px',
    background: 'rgba(15,23,42,0.4)',
    borderRadius: 8,
    border: '1px solid rgba(148,163,184,0.12)',
  },
  teamBlockLabel: {
    fontSize: 12,
    fontWeight: 900,
    color: '#f1f5f9',
    letterSpacing: 0.5,
    marginBottom: 6,
    paddingBottom: 4,
    borderBottom: '1px solid rgba(148,163,184,0.12)',
  },
  teamRow: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 },
  teamSubLabel: {
    fontSize: 10,
    fontWeight: 800,
    color: '#94a3b8',
    width: 26,
    flexShrink: 0,
    letterSpacing: 0.3,
  },
  teamLegend: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '6px 10px',
    marginBottom: 6,
    background: 'rgba(15,23,42,0.5)',
    borderRadius: 6,
    fontSize: 10,
    color: '#94a3b8',
  },
  teamLegendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    fontWeight: 700,
    color: '#cbd5e1',
  },
  teamLegendDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    display: 'inline-block',
  },
  teamLabel: { fontSize: 12, fontWeight: 700, color: '#cbd5e1' },
  teamJerseyPreview: { display: 'flex', justifyContent: 'center' },
  colorInputs: { display: 'flex', gap: 6, justifyContent: 'flex-end' },
  colorDot: { width: 20, height: 20, borderRadius: '50%', cursor: 'pointer', border: '2px solid rgba(255,255,255,0.2)', display: 'block' },
  addGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 },
  addBtn: { padding: '8px 10px', background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 8, color: '#e2e8f0', fontSize: 11, fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s' },
  addBtnWithColor: {
    padding: '8px 10px',
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 8,
    color: '#e2e8f0',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  addColorDot: {
    width: 12,
    height: 12,
    borderRadius: '50%',
    flexShrink: 0,
    border: '1px solid rgba(255,255,255,0.2)',
  },

  equipRow: {
    display: 'grid',
    gridTemplateColumns: '40px 40px 1fr',
    alignItems: 'center',
    gap: 10,
    padding: '6px 8px',
    background: 'rgba(30,41,59,0.4)',
    borderRadius: 8,
  },
  equipLabel: { fontSize: 12, fontWeight: 700, color: '#cbd5e1' },
  equipPreview: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: 'rgba(47,143,78,0.35)',
    borderRadius: 6,
    height: 30,
  },
  rotatePresets: {
    display: 'grid',
    gridTemplateColumns: 'repeat(8, 1fr)',
    gap: 3,
    marginTop: 4,
  },
  rotatePresetBtn: {
    padding: '4px 0',
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 4,
    color: '#cbd5e1',
    fontSize: 9,
    fontWeight: 600,
    cursor: 'pointer',
  },
  rotatePresetBtnActive: {
    background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
    borderColor: '#fbbf24',
    color: '#0f172a',
  },
  // v18: 선수 크기 프리셋 버튼
  scalePresetRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 4,
    marginTop: 6,
  },
  scalePresetBtn: {
    padding: '5px 0',
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 5,
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: 600,
    cursor: 'pointer',
  },
  scalePresetBtnActive: {
    background: 'linear-gradient(135deg, #22c55e, #16a34a)',
    borderColor: '#22c55e',
    color: '#0f172a',
    fontWeight: 800,
  },
  toolGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 },
  toolBtn: { padding: '8px 4px', background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 8, color: '#cbd5e1', fontSize: 9, fontWeight: 600, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 },
  toolBtnActive: { background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', borderColor: '#fbbf24', color: '#0f172a', boxShadow: '0 2px 8px rgba(251,191,36,0.3)' },
  annColorRow: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 },
  swatches: { display: 'flex', gap: 4 },
  swatch: { width: 18, height: 18, borderRadius: '50%', border: '2px solid', cursor: 'pointer' },
  empty: { fontSize: 11, color: '#64748b', padding: '8px 0', fontStyle: 'italic' },
  editBlock: { display: 'flex', flexDirection: 'column', gap: 8 },
  field: { display: 'flex', flexDirection: 'column', gap: 4 },
  fieldLabel: { fontSize: 10, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.8 },
  input: { padding: '6px 8px', background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 6, color: '#f1f5f9', fontSize: 12, outline: 'none' },
  teamPicker: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 },
  teamPickBtn: { padding: '6px 0', border: '2px solid', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer', background: 'transparent', color: '#cbd5e1' },
  colorPicker: { width: 32, height: 28, border: '1px solid rgba(148,163,184,0.2)', borderRadius: 6, cursor: 'pointer', background: 'transparent' },
  slider: { width: '100%', accentColor: '#22c55e' },
  deleteBtn: { padding: '6px 10px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 4 },
  bgRow: { display: 'flex', alignItems: 'center', gap: 8 },
  bgSwatches: { display: 'flex', gap: 4 },
  bgSwatch: { width: 22, height: 22, borderRadius: 6, border: '2px solid', cursor: 'pointer' },
  bgModeRow: { display: 'flex', gap: 4, marginBottom: 6 },
  bgModeBtn: {
    flex: 1,
    padding: '6px 8px',
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 6,
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  bgModeBtnActive: {
    background: 'linear-gradient(135deg, #22c55e, #16a34a)',
    borderColor: '#22c55e',
    color: '#0f172a',
    boxShadow: '0 2px 6px rgba(34,197,94,0.35)',
  },
  playBtn: { padding: '10px 16px', background: 'linear-gradient(135deg, #22c55e, #16a34a)', border: 'none', color: 'white', fontSize: 12, fontWeight: 700, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, boxShadow: '0 4px 12px rgba(34,197,94,0.3)' },
  shortcutBox: { marginTop: 20, padding: 10, background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(148,163,184,0.1)', borderRadius: 8 },
  shortcutTitle: { fontSize: 10, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: '#64748b', marginBottom: 8 },
  shortcutRow: { fontSize: 11, color: '#94a3b8', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 },
  kbd: { background: 'rgba(30,41,59,0.9)', border: '1px solid rgba(148,163,184,0.3)', borderRadius: 3, padding: '1px 5px', fontSize: 10, fontFamily: 'monospace', color: '#f1f5f9' },
  main: { flex: 1, padding: '24px 32px', display: 'flex', flexDirection: 'column', minWidth: 0 },
  canvasHeader: { display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 },
  cutIndicator: { display: 'flex', alignItems: 'baseline', gap: 6, padding: '6px 14px', background: 'rgba(30,41,59,0.6)', borderRadius: 20, border: '1px solid rgba(148,163,184,0.15)' },
  cutIndicatorLabel: { fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 700 },
  cutIndicatorValue: { fontSize: 22, fontWeight: 900, color: '#22c55e', fontFamily: "'Bebas Neue', Impact, sans-serif" },
  cutIndicatorOf: { fontSize: 12, color: '#94a3b8', fontWeight: 600 },
  livePulse: { padding: '4px 10px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5', fontSize: 10, fontWeight: 700, borderRadius: 12, letterSpacing: 1.5 },
  // v22: 2D/3D 토글
  viewToggle: {
    display: 'flex',
    background: 'rgba(15,23,42,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 8,
    overflow: 'hidden',
    flexShrink: 0,
  },
  viewToggleBtn: {
    padding: '5px 14px',
    background: 'transparent',
    border: 'none',
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: 800,
    cursor: 'pointer',
    letterSpacing: 1,
    transition: 'all 0.15s',
  },
  viewToggleBtnActive: {
    background: 'rgba(148,163,184,0.2)',
    color: '#f1f5f9',
  },
  toolIndicator: { padding: '4px 12px', background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.4)', color: '#fde047', fontSize: 11, fontWeight: 700, borderRadius: 12, letterSpacing: 0.5 },

  // v14: 라이브러리 저장/열기 버튼
  libSaveBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '6px 12px',
    background: 'linear-gradient(135deg, #22c55e, #16a34a)',
    border: 'none',
    borderRadius: 8,
    color: 'white',
    fontSize: 11,
    fontWeight: 800,
    cursor: 'pointer',
    letterSpacing: 0.3,
    boxShadow: '0 3px 10px rgba(34,197,94,0.25)',
  },
  libLoadBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '6px 12px',
    background: 'rgba(99,102,241,0.15)',
    border: '1px solid rgba(99,102,241,0.4)',
    borderRadius: 8,
    color: '#a5b4fc',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
    letterSpacing: 0.3,
  },
  canvasWrap: { position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', flex: 1 },
  footer: { marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#64748b' },
  footerLabel: { padding: '2px 6px', background: 'rgba(251,191,36,0.15)', color: '#fde047', borderRadius: 4, marginRight: 6, fontWeight: 700 },
  footerMeta: { fontFamily: 'monospace', fontSize: 10, letterSpacing: 0.5 },
  clearPathsBtn: {
    padding: '3px 10px',
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.2)',
    color: '#e2e8f0',
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 700,
    cursor: 'pointer',
    letterSpacing: 0.3,
  },
};

const modalStyles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.6)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: 20,
  },
  modal: {
    background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 16,
    width: '100%',
    maxWidth: 420,
    boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
    overflow: 'hidden',
  },
  header: {
    padding: '18px 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottom: '1px solid rgba(148,163,184,0.1)',
  },
  title: {
    fontSize: 22,
    fontWeight: 900,
    color: '#4ade80',
    fontFamily: "'Bebas Neue', Impact, sans-serif",
    letterSpacing: 1.5,
  },
  subtitle: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    background: 'rgba(148,163,184,0.1)',
    border: 'none',
    color: '#cbd5e1',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 },
  notice: {
    padding: '8px 10px',
    background: 'rgba(251,191,36,0.1)',
    border: '1px solid rgba(251,191,36,0.3)',
    color: '#fde047',
    borderRadius: 6,
    fontSize: 11,
    lineHeight: 1.5,
  },
  fieldLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 4,
  },
  teamGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 8,
  },
  teamBtn: {
    padding: '12px 0',
    border: '2px solid',
    borderRadius: 10,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  sideRow: { display: 'flex', gap: 6 },
  sideBtn: {
    flex: 1,
    padding: '8px 10px',
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 8,
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: 600,
    cursor: 'pointer',
  },
  sideBtnActive: {
    background: 'linear-gradient(135deg, rgba(34,197,94,0.2), rgba(34,197,94,0.1))',
    borderColor: '#22c55e',
    color: '#4ade80',
  },
  footer: {
    padding: '14px 20px',
    display: 'flex',
    gap: 8,
    justifyContent: 'flex-end',
    borderTop: '1px solid rgba(148,163,184,0.1)',
    background: 'rgba(0,0,0,0.15)',
  },
  cancelBtn: {
    padding: '8px 16px',
    background: 'transparent',
    border: '1px solid rgba(148,163,184,0.3)',
    color: '#cbd5e1',
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  applyBtn: {
    padding: '8px 16px',
    border: 'none',
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 800,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    letterSpacing: 0.5,
  },
};

// v11: 선수단 전용 스타일
const squadStyles = {
  container: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    padding: '24px 32px 40px',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 20,
    flexWrap: 'wrap',
  },
  headerLeft: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  teamName: {
    fontSize: 28,
    fontWeight: 900,
    color: '#f1f5f9',
    letterSpacing: 0.5,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    fontFamily: "'Bebas Neue', Impact, sans-serif",
  },
  teamNameInput: {
    fontSize: 28,
    fontWeight: 900,
    background: 'rgba(15,23,42,0.8)',
    border: '2px solid rgba(34,197,94,0.5)',
    borderRadius: 6,
    padding: '2px 10px',
    color: '#f1f5f9',
    outline: 'none',
    fontFamily: "'Bebas Neue', Impact, sans-serif",
    letterSpacing: 0.5,
  },
  teamSub: {
    fontSize: 11,
    color: '#94a3b8',
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: 700,
  },
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 8,
  },
  statPill: {
    padding: '8px 14px',
    background: 'rgba(15,23,42,0.6)',
    border: '1px solid',
    borderRadius: 10,
    textAlign: 'center',
    minWidth: 80,
  },
  statPillValue: {
    fontSize: 20,
    fontWeight: 900,
    lineHeight: 1,
    fontFamily: "'Bebas Neue', Impact, sans-serif",
  },
  statPillLabel: {
    fontSize: 9,
    color: '#94a3b8',
    marginTop: 2,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: 700,
  },
  controls: {
    display: 'flex',
    gap: 10,
    alignItems: 'center',
    flexWrap: 'wrap',
    padding: '12px 14px',
    background: 'rgba(15,23,42,0.5)',
    borderRadius: 10,
    border: '1px solid rgba(148,163,184,0.1)',
  },
  filterTabs: {
    display: 'flex',
    gap: 4,
    flex: 1,
  },
  filterTab: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '6px 12px',
    background: 'transparent',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 7,
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  filterTabActive: {
    background: 'rgba(34,197,94,0.12)',
    borderColor: '#22c55e',
    color: '#4ade80',
  },
  filterCount: {
    fontSize: 9,
    padding: '1px 5px',
    background: 'rgba(148,163,184,0.15)',
    borderRadius: 5,
    color: '#cbd5e1',
    fontFamily: 'monospace',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '6px 10px',
    background: 'rgba(15,23,42,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 7,
    width: 200,
  },
  searchInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    color: '#f1f5f9',
    fontSize: 12,
    outline: 'none',
  },
  addPlayerBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 14px',
    background: 'linear-gradient(135deg, #22c55e, #16a34a)',
    border: 'none',
    borderRadius: 8,
    color: 'white',
    fontSize: 12,
    fontWeight: 800,
    cursor: 'pointer',
    letterSpacing: 0.3,
    boxShadow: '0 3px 10px rgba(34,197,94,0.3)',
  },
  attrConfigBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '7px 12px',
    background: 'rgba(99,102,241,0.12)',
    border: '1px solid rgba(99,102,241,0.4)',
    borderRadius: 8,
    color: '#a5b4fc',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
    letterSpacing: 0.3,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: 14,
  },
  empty: {
    gridColumn: '1 / -1',
    textAlign: 'center',
    padding: '60px 20px',
    color: '#94a3b8',
    fontSize: 13,
  },

  // 카드
  card: {
    position: 'relative',
    background: 'linear-gradient(135deg, rgba(30,41,59,0.9) 0%, rgba(15,23,42,0.9) 100%)',
    border: '1px solid rgba(148,163,184,0.15)',
    borderRadius: 14,
    padding: '14px 16px',
    cursor: 'pointer',
    overflow: 'hidden',
    transition: 'all 0.15s',
    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
  },
  cardAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardNumber: {
    fontSize: 32,
    fontWeight: 900,
    lineHeight: 1,
    fontFamily: "'Bebas Neue', Impact, sans-serif",
    letterSpacing: 1,
  },
  cardPosBadge: {
    padding: '3px 8px',
    fontSize: 10,
    fontWeight: 900,
    color: '#0f172a',
    borderRadius: 5,
    letterSpacing: 0.8,
  },
  cardName: {
    fontSize: 15,
    fontWeight: 800,
    color: '#f1f5f9',
    marginTop: 4,
    letterSpacing: 0.2,
  },
  cardMeta: {
    display: 'flex',
    gap: 6,
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  cardAttributes: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    marginBottom: 10,
  },
  attrRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  attrIcon: {
    fontSize: 8,
    width: 24,
    textAlign: 'right',
    color: '#94a3b8',
    fontWeight: 700,
    letterSpacing: -0.3,
    flexShrink: 0,
    fontFamily: 'system-ui, sans-serif',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  attrBar: {
    flex: 1,
    height: 5,
    background: 'rgba(15,23,42,0.8)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  attrFill: {
    height: '100%',
    borderRadius: 3,
    transition: 'width 0.3s',
  },
  attrVal: {
    fontSize: 10,
    fontWeight: 800,
    color: '#cbd5e1',
    width: 16,
    textAlign: 'right',
    fontFamily: 'monospace',
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTop: '1px solid rgba(148,163,184,0.1)',
  },
  cardOverall: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '4px 10px',
    border: '2px solid',
    borderRadius: 6,
  },
  cardOverallLabel: {
    fontSize: 8,
    fontWeight: 800,
    color: '#94a3b8',
    letterSpacing: 1,
  },
  cardOverallValue: {
    fontSize: 18,
    fontWeight: 900,
    lineHeight: 1,
    fontFamily: "'Bebas Neue', Impact, sans-serif",
  },
  cardCondition: {
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 0.3,
  },

  // 편집 모달
  modalFieldLabel: {
    fontSize: 9,
    color: '#94a3b8',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  modalInput: {
    width: '100%',
    padding: '7px 10px',
    background: 'rgba(15,23,42,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 6,
    color: '#f1f5f9',
    fontSize: 12,
    outline: 'none',
    boxSizing: 'border-box',
  },
  posGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: 4,
  },
  attrEditRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  attrEditLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    width: 70,
    fontSize: 11,
    fontWeight: 700,
    color: '#cbd5e1',
  },
  attrEditValue: {
    width: 28,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: 900,
    fontFamily: "'Bebas Neue', Impact, sans-serif",
  },
};

// v12: 능력치 편집 모달 스타일
const attrEditStyles = {
  defCard: {
    display: 'flex',
    gap: 10,
    padding: 12,
    background: 'rgba(15,23,42,0.5)',
    border: '1px solid rgba(148,163,184,0.15)',
    borderRadius: 10,
  },
  orderCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  orderBtn: {
    width: 22,
    height: 22,
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 4,
    color: '#cbd5e1',
    fontSize: 9,
    cursor: 'pointer',
  },
  mainCol: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  topRow: {
    display: 'flex',
    gap: 6,
    alignItems: 'center',
  },
  iconBtn: {
    width: 34,
    height: 34,
    fontSize: 18,
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 7,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelInput: {
    flex: 1,
    padding: '7px 10px',
    background: 'rgba(15,23,42,0.8)',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 6,
    color: '#f1f5f9',
    fontSize: 13,
    fontWeight: 700,
    outline: 'none',
  },
  removeBtn: {
    width: 28,
    height: 28,
    background: 'rgba(239,68,68,0.12)',
    border: '1px solid rgba(239,68,68,0.3)',
    color: '#fca5a5',
    borderRadius: 6,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPicker: {
    display: 'grid',
    gridTemplateColumns: 'repeat(10, 1fr)',
    gap: 4,
    padding: 8,
    background: 'rgba(15,23,42,0.6)',
    borderRadius: 6,
    border: '1px solid rgba(148,163,184,0.15)',
  },
  iconOption: {
    width: 28,
    height: 28,
    fontSize: 16,
    background: 'transparent',
    border: '1px solid transparent',
    borderRadius: 5,
    cursor: 'pointer',
  },
  iconOptionActive: {
    background: 'rgba(251,191,36,0.2)',
    border: '1px solid #fbbf24',
  },
  rangeRow: {
    display: 'flex',
    gap: 6,
    alignItems: 'flex-end',
  },
  rangeCol: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  rangeLabel: {
    fontSize: 9,
    color: '#94a3b8',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  numInput: {
    padding: '5px 8px',
    background: 'rgba(15,23,42,0.8)',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 5,
    color: '#f1f5f9',
    fontSize: 12,
    textAlign: 'center',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: 'monospace',
  },
  rangeArrow: {
    fontSize: 14,
    color: '#64748b',
    alignSelf: 'center',
    marginTop: 12,
  },
  invertLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: '5px 8px',
    background: 'rgba(15,23,42,0.6)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 5,
    fontSize: 9,
    color: '#cbd5e1',
    fontWeight: 600,
    cursor: 'pointer',
    lineHeight: 1.2,
    marginTop: 12,
  },
  preview: {
    fontSize: 10,
    color: '#94a3b8',
    fontFamily: 'monospace',
    padding: '5px 8px',
    background: 'rgba(15,23,42,0.4)',
    borderRadius: 5,
    border: '1px dashed rgba(148,163,184,0.2)',
  },
  addBtn: {
    padding: '8px 14px',
    background: 'linear-gradient(135deg, #22c55e, #16a34a)',
    border: 'none',
    borderRadius: 7,
    color: 'white',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 5,
  },
  resetBtn: {
    padding: '8px 14px',
    background: 'rgba(148,163,184,0.1)',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 7,
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
  },
};

// v14: 라이브러리 전용 스타일
const libStyles = {
  container: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    padding: '24px 32px 40px',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 900,
    color: '#f1f5f9',
    letterSpacing: 0.5,
    fontFamily: "'Bebas Neue', Impact, sans-serif",
  },
  subtitle: {
    fontSize: 11,
    color: '#94a3b8',
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: 700,
    marginTop: 2,
  },
  stats: {
    display: 'flex',
    gap: 8,
  },
  statItem: {
    padding: '8px 14px',
    background: 'rgba(99,102,241,0.12)',
    border: '1px solid rgba(99,102,241,0.4)',
    borderRadius: 10,
    textAlign: 'center',
    minWidth: 70,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 900,
    color: '#a5b4fc',
    lineHeight: 1,
    fontFamily: "'Bebas Neue', Impact, sans-serif",
  },
  statLabel: {
    fontSize: 9,
    color: '#94a3b8',
    marginTop: 2,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: 700,
  },
  subTabs: {
    display: 'flex',
    gap: 4,
    borderBottom: '1px solid rgba(148,163,184,0.15)',
  },
  subTab: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '10px 16px',
    background: 'transparent',
    border: 'none',
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: 700,
    borderBottom: '2px solid transparent',
    marginBottom: -1,
  },
  subTabActive: {
    color: '#4ade80',
    borderBottom: '2px solid #22c55e',
  },
  subTabCount: {
    marginLeft: 2,
    fontSize: 10,
    background: 'rgba(34,197,94,0.2)',
    color: '#4ade80',
    padding: '1px 6px',
    borderRadius: 8,
    fontWeight: 800,
    fontFamily: 'monospace',
  },
  subTabSoon: {
    marginLeft: 2,
    fontSize: 9,
    background: 'rgba(148,163,184,0.15)',
    color: '#94a3b8',
    padding: '1px 5px',
    borderRadius: 6,
    fontWeight: 700,
  },
  controls: {
    display: 'flex',
    gap: 10,
    alignItems: 'center',
    flexWrap: 'wrap',
    padding: '12px 14px',
    background: 'rgba(15,23,42,0.5)',
    borderRadius: 10,
    border: '1px solid rgba(148,163,184,0.1)',
  },
  filterTabs: {
    display: 'flex',
    gap: 4,
    flex: 1,
    flexWrap: 'wrap',
  },
  filterTab: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '5px 10px',
    background: 'transparent',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 7,
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  filterTabActive: {
    background: 'rgba(99,102,241,0.15)',
    borderColor: '#6366f1',
    color: '#a5b4fc',
  },
  filterCount: {
    fontSize: 9,
    padding: '1px 5px',
    background: 'rgba(148,163,184,0.15)',
    borderRadius: 5,
    color: '#cbd5e1',
    fontFamily: 'monospace',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '6px 10px',
    background: 'rgba(15,23,42,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 7,
    width: 200,
  },
  searchInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    color: '#f1f5f9',
    fontSize: 12,
    outline: 'none',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: 16,
  },
  empty: {
    textAlign: 'center',
    padding: '60px 20px',
  },
  card: {
    position: 'relative',
    background: 'linear-gradient(135deg, rgba(30,41,59,0.9) 0%, rgba(15,23,42,0.9) 100%)',
    border: '1px solid rgba(148,163,184,0.15)',
    borderRadius: 14,
    overflow: 'hidden',
    transition: 'all 0.15s',
    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
    display: 'flex',
    flexDirection: 'column',
  },
  cardAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    zIndex: 1,
  },
  thumbnail: {
    width: '100%',
    aspectRatio: '560 / 420',
    background: '#2f8f4e',
    borderBottom: '1px solid rgba(148,163,184,0.15)',
    overflow: 'hidden',
  },
  cardBody: {
    padding: '12px 14px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardCatBadge: {
    fontSize: 10,
    fontWeight: 800,
    padding: '3px 8px',
    borderRadius: 5,
    letterSpacing: 0.3,
  },
  cardDate: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: 600,
  },
  cardName: {
    fontSize: 15,
    fontWeight: 800,
    color: '#f1f5f9',
    letterSpacing: 0.2,
    lineHeight: 1.3,
  },
  cardMeta: {
    fontSize: 10,
    color: '#94a3b8',
    fontFamily: 'monospace',
    letterSpacing: 0.3,
  },
  cardActions: {
    display: 'flex',
    gap: 5,
    marginTop: 6,
  },
  cardActionBtn: {
    flex: 1,
    padding: '7px 10px',
    border: 'none',
    borderRadius: 6,
    fontSize: 11,
    fontWeight: 800,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    letterSpacing: 0.3,
  },
  cardActionBtnSmall: {
    width: 30,
    padding: '7px 0',
    background: 'rgba(30,41,59,0.8)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 6,
    color: '#cbd5e1',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 저장 모달
  label: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '9px 12px',
    background: 'rgba(15,23,42,0.8)',
    border: '1px solid rgba(148,163,184,0.25)',
    borderRadius: 7,
    color: '#f1f5f9',
    fontSize: 13,
    outline: 'none',
    boxSizing: 'border-box',
  },
  catGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 6,
  },
  catBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 10px',
    background: 'rgba(30,41,59,0.6)',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: 7,
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  metaInfo: {
    padding: '8px 10px',
    background: 'rgba(15,23,42,0.5)',
    border: '1px dashed rgba(148,163,184,0.2)',
    borderRadius: 6,
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
};

// v15: 훈련 안내 페이지 스타일
const trainPreviewStyles = {
  featureGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 10,
    marginTop: 8,
    textAlign: 'left',
  },
  featureCard: {
    padding: '12px 14px',
    background: 'rgba(15,23,42,0.5)',
    border: '1px solid rgba(148,163,184,0.15)',
    borderRadius: 10,
  },
  featureIcon: {
    fontSize: 22,
    marginBottom: 4,
  },
  featureLabel: {
    fontSize: 13,
    fontWeight: 800,
    color: '#f1f5f9',
    letterSpacing: 0.3,
  },
  featureDesc: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 3,
    lineHeight: 1.4,
  },
  linkBtn: {
    background: 'transparent',
    border: 'none',
    color: '#4ade80',
    fontSize: 12,
    fontWeight: 800,
    cursor: 'pointer',
    textDecoration: 'underline',
    padding: 0,
  },
};
