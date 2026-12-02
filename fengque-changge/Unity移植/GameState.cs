using System;
using System.Collections.Generic;

namespace Fengque.UnityPort
{
    // Serializable game data only. Never store UnityEngine.Object references here.
    [Serializable]
    public sealed class GameState
    {
        public int schemaVersion = 1;
        public int turn;
        public string phase = "court";
        public int randomSeed;
        public PlayerState player = new PlayerState();
        public ResourceState resources = new ResourceState();
        public List<RegionState> regions = new List<RegionState>();
        public List<CountryState> countries = new List<CountryState>();
        public List<CharacterState> characters = new List<CharacterState>();
        public List<StoryState> stories = new List<StoryState>();
        public List<WorldLogState> logs = new List<WorldLogState>();
    }

    [Serializable] public sealed class PlayerState { public string id; public string name; public int age; }
    [Serializable] public sealed class ResourceState
    {
        public int treasury;
        public int grain;
        public int wood;
        public int iron;
        public int horses;
        public int stability;
        public int soldiers;
        public int morale;
    }
    [Serializable] public sealed class RegionState
    {
        public string id;
        public string name;
        public string ownerId;
        public int population;
        public int loyalty;
        public int prosperity;
        public int garrison;
        public string governorId;
    }
    [Serializable] public sealed class CountryState
    {
        public string id;
        public string name;
        public int relation;
        public int prosperity;
        public int power;
        public bool atWar;
    }
    [Serializable] public sealed class CharacterState
    {
        public string id;
        public string name;
        public int age;
        public string personalityId;
        public string familyId;
        public string locationId;
        public bool alive;
    }
    [Serializable] public sealed class StoryState
    {
        public string id;
        public string definitionId;
        public int stage;
        public bool completed;
    }
    [Serializable] public sealed class WorldLogState
    {
        public string id;
        public int turn;
        public string category;
        public string text;
        public string actorId;
    }
}
