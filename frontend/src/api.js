
import axios from "axios";

const API = axios.create({
  baseURL: "https://taskflow-backend-dmxc.onrender.com/api",
});

export default API;
