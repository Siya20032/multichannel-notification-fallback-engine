
import { io } from "socket.io-client";

const socket = io("http://localhost:5002", {
  autoConnect: false,
  transports: ["websocket", "polling"],
});

export default socket;
