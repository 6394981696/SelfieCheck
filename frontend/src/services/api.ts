
import axios from "axios";

const api = axios.create({
  baseURL: "https://selfiecheck-1.onrender.com/api",
  headers: {
    "Content-Type": "application/json"
  }
});

export default api;
