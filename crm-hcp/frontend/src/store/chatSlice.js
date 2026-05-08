import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../services/api';

export const sendChatMessage = createAsyncThunk(
  'chat/send',
  async ({ messages, hcpId, repName }) => {
    const res = await api.post('/chat', {
      messages,
      hcp_id: hcpId,
      rep_name: repName || 'Field Rep',
    });
    return res.data;
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [],
    loading: false,
    lastToolUsed: null,
    lastToolData: null,
  },
  reducers: {
    addUserMessage(state, action) {
      state.messages.push({ role: 'user', content: action.payload });
    },
    clearChat(state) {
      state.messages = [];
      state.lastToolUsed = null;
      state.lastToolData = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendChatMessage.pending, (state) => {
        state.loading = true;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.messages.push({ role: 'assistant', content: action.payload.reply });
        state.lastToolUsed = action.payload.tool_used;
        state.lastToolData = action.payload.data;
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.loading = false;
        state.messages.push({
          role: 'assistant',
          content: 'Sorry, something went wrong. Please try again.',
        });
      });
  },
});

export const { addUserMessage, clearChat } = chatSlice.actions;
export default chatSlice.reducer;
