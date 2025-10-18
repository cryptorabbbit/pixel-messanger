import './App.css'
import abi from "./PixelMessengerABI.json"; // ✅ ABI file for the PixelMessenger contract
import React, { useEffect, useState } from "react";
import { ethers } from "ethers";

const CONTRACT_ADDRESS = "0x3441571C52A233b4b264898Af3d8c1dA55581641"; // ⚠️ Replace with your deployed contract address

const App = () => {
  const [account, setAccount] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // ------------------------------------------------------
  // Connect wallet using MetaMask
  // ------------------------------------------------------
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert("Please install MetaMask first!");
        return;
      }
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      setAccount(accounts[0]);
    } catch (err) {
      console.error(err);
      setError("Failed to connect wallet.");
    }
  };

  // ------------------------------------------------------
  // Create contract instance (await signer for ethers v6)
  // ------------------------------------------------------
  const getContract = async () => {
    if (!window.ethereum) throw new Error("MetaMask not detected.");
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, signer);
    return contract;
  };

  // ------------------------------------------------------
  // Send a new message
  // ------------------------------------------------------
  const sendMessage = async () => {
    if (!message.trim()) return;
    setIsLoading(true);
    setError("");
    try {
      const contract = await getContract();
      const tx = await contract.sendMessage(message);
      await tx.wait(); // Wait for transaction confirmation
      setMessage("");
      // Reload messages immediately after sending
      await loadMessages();
    } catch (err) {
      console.error("Transaction failed:", err);
      setError("Failed to send message.");
    }
    setIsLoading(false);
  };

  // ------------------------------------------------------
  // Load all messages from the blockchain
  // ------------------------------------------------------
  const loadMessages = async () => {
    try {
      const contract = await getContract();
      const msgs = await contract.getMessages();
      setMessages(msgs);
    } catch (err) {
      console.error("Error loading messages:", err);
      if (err.code === "BAD_DATA") {
        setError(
          "Could not decode data. Check contract address, ABI, or network (Base)."
        );
      } else {
        setError("Failed to load messages.");
      }
    }
  };

  // ------------------------------------------------------
  // Listen for new MessagePosted events and auto-update UI
  // ------------------------------------------------------
  const subscribeToEvents = async () => {
    try {
      const contract = await getContract();
      contract.on("MessagePosted", async (id, from, text, timestamp) => {
        // Option 1: Reload all messages
        await loadMessages();
        // Option 2 (faster): Append only the new one
        // setMessages((prev) => [...prev, text]);
      });
    } catch (err) {
      console.error("Failed to subscribe to events:", err);
    }
  };

  // ------------------------------------------------------
  // Auto-load and subscribe when wallet is connected
  // ------------------------------------------------------
  useEffect(() => {
    if (account) {
      loadMessages();
      subscribeToEvents();
    }
  }, [account]);

  // ------------------------------------------------------
  // Render UI
  // ------------------------------------------------------
  return (
    <div className="app-container">
      <h1 className="title">💬 Pixel Messenger</h1>

      {!account ? (
        <button onClick={connectWallet} className="connect-btn">
          Connect Wallet
        </button>
      ) : (
        <>
          <div className="account-text">
            Connected: {account.slice(0, 6)}...{account.slice(-4)}
          </div>

          <div className="message-box">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input"
              placeholder="Type your message..."
              rows="3"
            />

            <button
              onClick={sendMessage}
              disabled={isLoading}
              className="send-btn"
            >
              {isLoading ? "Sending..." : "Send"}
            </button>

            {error && <div className="error">{error}</div>}

            <div className="messages">
              <h2 className="subtitle">Messages:</h2>
              {messages.length === 0 && (
                <p className="no-msg">No messages yet.</p>
              )}
              {messages.map((msg, idx) => (
                <div key={idx} className="message">
                  <span className="msg-index">{idx + 1}. </span>
                  <span>{msg}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default App;
