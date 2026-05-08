import { configureStore } from '@reduxjs/toolkit';
import interactionsReducer from './interactionsSlice';
import hcpReducer from './hcpSlice';
import chatReducer from './chatSlice';

export const store = configureStore({
  reducer: {
    interactions: interactionsReducer,
    hcp: hcpReducer,
    chat: chatReducer,
  },
});
