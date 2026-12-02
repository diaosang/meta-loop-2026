using System;

namespace Fengque.UnityPort
{
    // UI sends a command; the rules service validates and applies it.
    [Serializable]
    public sealed class GameCommand
    {
        public string id;
        public int turn;
        public string phase;       // "court" or "private"
        public string type;        // e.g. ResolveIncident, InteractNpc, AdvanceMonth
        public string targetId;    // stable entity ID; empty when not applicable
        public string optionId;    // selected option; empty when not applicable
        public string payloadJson; // optional typed payload during early migration
    }

    [Serializable]
    public sealed class CommandResult
    {
        public bool ok;
        public string reason;
        public string message;
        public string eventId;
    }
}
