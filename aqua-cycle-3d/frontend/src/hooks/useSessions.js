import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import useAsync from "./useAsync";

export default function useSessions(basePath) {
  const params = useParams();
  const navigate = useNavigate();
  const sessions = useAsync(() => api.simulations.list({ limit: 100 }), []);
  const urlId = params.sessionId ? Number(params.sessionId) : null;
  const [selectedId, setSelectedId] = useState(urlId);

  useEffect(() => {
    if (urlId) {
      setSelectedId(urlId);
      return;
    }
    if (!selectedId && sessions.data?.length) {
      setSelectedId(sessions.data[0].id);
    }
  }, [urlId, sessions.data, selectedId]);

  const select = (id) => {
    if (!id) return;
    const numeric = Number(id);
    setSelectedId(numeric);
    navigate(`${basePath}/${numeric}`);
  };

  const selected =
    sessions.data?.find((session) => session.id === selectedId) || sessions.data?.[0] || null;

  return {
    sessions: sessions.data || [],
    loading: sessions.loading,
    error: sessions.error,
    reload: sessions.reload,
    selectedId: selected?.id || selectedId,
    selected,
    select,
  };
}
