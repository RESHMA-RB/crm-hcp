import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../services/api';

export const fetchHCPs = createAsyncThunk('hcp/fetchAll', async () => {
  const res = await api.get('/hcps');
  return res.data;
});

const hcpSlice = createSlice({
  name: 'hcp',
  initialState: {
    list: [],
    selected: null,
    loading: false,
  },
  reducers: {
    selectHCP(state, action) {
      state.selected = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHCPs.pending, (state) => { state.loading = true; })
      .addCase(fetchHCPs.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
        if (!state.selected && action.payload.length > 0) {
          state.selected = action.payload[0];
        }
      });
  },
});

export const { selectHCP } = hcpSlice.actions;
export default hcpSlice.reducer;
