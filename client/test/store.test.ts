import { beforeEach, describe, expect, it } from 'vitest';
import type { RoomState } from '../../shared/types';
import { applyRoomState, clearRoom, resetStore, useStore } from '../src/state/store';

const room = (over: Partial<RoomState> = {}): RoomState => ({
  code: 'ABCDE',
  config: { name: 'Sala', rounds: 3, turnSeconds: 15 },
  phase: 'waiting',
  players: [],
  score: {},
  roundNumber: 0,
  deadline: null,
  rematchVotes: [],
  closesAt: 1000,
  ...over,
});

beforeEach(() => resetStore());

describe('store', () => {
  it('room:state reemplaza el estado (idempotente)', () => {
    applyRoomState(room({ roundNumber: 1 }));
    applyRoomState(room({ roundNumber: 2 }));
    expect(useStore.getState().room?.roundNumber).toBe(2);
  });

  it('quita el aviso de cierre cuando closesAt se pospone (hubo actividad)', () => {
    useStore.setState({ closing: { closesAt: 1000 } });
    applyRoomState(room({ closesAt: 1000 }));
    expect(useStore.getState().closing).not.toBeNull();
    applyRoomState(room({ closesAt: 5000 }));
    expect(useStore.getState().closing).toBeNull();
  });

  it('una partida nueva (countdown) limpia los restos de la anterior', () => {
    useStore.setState({
      lastOver: { winnerId: 'a', score: {}, reason: 'normal' },
      myMove: 'rock',
      moved: ['a'],
    });
    applyRoomState(room({ phase: 'countdown' }));
    const s = useStore.getState();
    expect(s.lastOver).toBeNull();
    expect(s.myMove).toBeNull();
    expect(s.moved).toEqual([]);
  });

  it('clearRoom limpia sala, chat y estado de ronda', () => {
    useStore.setState({ room: room(), chat: [{ id: '1', playerId: 'a', name: 'A', color: '#000000', text: 'x', ts: 1 }] });
    clearRoom();
    expect(useStore.getState().room).toBeNull();
    expect(useStore.getState().chat).toEqual([]);
  });
});
