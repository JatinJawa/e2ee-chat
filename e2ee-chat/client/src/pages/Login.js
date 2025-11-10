import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";
import { initCrypto, getLocalPublicKeyBase64 } from "../utils/crypto.js";
import { getOrCreateDeviceId } from "../utils/deviceId.js";
import { uploadDeviceKeys } from "../api/api";

const Login = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await API.post("/auth/login", form);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // Ensure local keypair exists and upload public key as device keys
      await initCrypto();
      const pub = getLocalPublicKeyBase64();
      const deviceId = getOrCreateDeviceId();
      try {
        await uploadDeviceKeys({
          deviceId,
          deviceName: navigator.userAgent.substring(0, 50),
          identityPublicKey: pub,
          keyAgreementPublicKey: pub,
          signedPrekey: pub,
          signedPrekeySignature: "",
          oneTimePrekeys: [],
        });
      } catch (e2) {
        console.warn("Device key upload failed (continuing):", e2?.message || e2);
      }

      navigate("/chat", { replace: true });
    } catch (err) {
      const errorMessage = err.response?.data?.error || "Invalid credentials or server error.";
      setError(errorMessage);
    }
  };

  return (
    <div className="auth-form">
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
        <input name="email" type="email" placeholder="Email" onChange={handleChange} />
        <input name="password" type="password" placeholder="Password" onChange={handleChange} />
        <button type="submit">Login</button>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  );
};

export default Login;
