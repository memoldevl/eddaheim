using System;
using System.Collections.Generic;
using Newtonsoft.Json;

namespace Eddaheim.Networking
{
    [Serializable]
    public sealed class GameSnapshot
    {
        [JsonProperty("type")] public string Type;
        [JsonProperty("players")] public List<EntityState> Players = new();
        [JsonProperty("world")] public WorldState World = new();
        [JsonProperty("events")] public List<GameEvent> Events = new();
    }

    [Serializable]
    public sealed class WorldState
    {
        [JsonProperty("monsters")] public List<EntityState> Monsters = new();
        [JsonProperty("structures")] public List<StructureState> Structures = new();
        [JsonProperty("zones")] public List<ZoneState> Zones = new();
        [JsonProperty("maps")] public List<MapState> Maps = new();
        [JsonProperty("warps")] public List<WarpState> Warps = new();
        [JsonProperty("questGivers")] public List<QuestGiverState> QuestGivers = new();
        [JsonProperty("lootBags")] public List<LootBagState> LootBags = new();
    }

    [Serializable]
    public sealed class EntityState
    {
        [JsonProperty("id")] public string Id;
        [JsonProperty("accountId")] public string AccountId;
        [JsonProperty("name")] public string Name;
        [JsonProperty("faction")] public string Faction;
        [JsonProperty("job")] public string Job;
        [JsonProperty("mapId")] public string MapId;
        [JsonProperty("zone")] public string Zone;
        [JsonProperty("element")] public string Element;
        [JsonProperty("x")] public float X;
        [JsonProperty("y")] public float Y;
        [JsonProperty("hp")] public float Hp;
        [JsonProperty("maxHp")] public float MaxHp;
        [JsonProperty("level")] public int Level;
        [JsonProperty("dead")] public bool Dead;
        [JsonProperty("boss")] public bool Boss;
    }

    [Serializable]
    public sealed class StructureState
    {
        [JsonProperty("id")] public string Id;
        [JsonProperty("mapId")] public string MapId;
        [JsonProperty("type")] public string Type;
        [JsonProperty("ownerId")] public string OwnerId;
        [JsonProperty("x")] public float X;
        [JsonProperty("y")] public float Y;
        [JsonProperty("hp")] public float Hp;
        [JsonProperty("maxHp")] public float MaxHp;
    }

    [Serializable]
    public sealed class ZoneState
    {
        [JsonProperty("id")] public string Id;
        [JsonProperty("mapId")] public string MapId;
        [JsonProperty("name")] public string Name;
        [JsonProperty("color")] public string Color;
        [JsonProperty("pvp")] public bool Pvp;
        [JsonProperty("protected")] public bool Protected;
        [JsonProperty("bounds")] public BoundsState Bounds;
    }

    [Serializable]
    public sealed class BoundsState
    {
        [JsonProperty("xMin")] public float XMin;
        [JsonProperty("xMax")] public float XMax;
        [JsonProperty("yMin")] public float YMin;
        [JsonProperty("yMax")] public float YMax;
    }

    [Serializable]
    public sealed class MapState
    {
        [JsonProperty("id")] public string Id;
        [JsonProperty("name")] public string Name;
        [JsonProperty("width")] public float Width;
        [JsonProperty("height")] public float Height;
    }

    [Serializable]
    public sealed class WarpState
    {
        [JsonProperty("id")] public string Id;
        [JsonProperty("name")] public string Name;
        [JsonProperty("fromMapId")] public string FromMapId;
        [JsonProperty("toMapId")] public string ToMapId;
        [JsonProperty("x")] public float X;
        [JsonProperty("y")] public float Y;
        [JsonProperty("toX")] public float ToX;
        [JsonProperty("toY")] public float ToY;
    }

    [Serializable]
    public sealed class QuestGiverState
    {
        [JsonProperty("id")] public string Id;
        [JsonProperty("name")] public string Name;
        [JsonProperty("role")] public string Role;
        [JsonProperty("mapId")] public string MapId;
        [JsonProperty("x")] public float X;
        [JsonProperty("y")] public float Y;
        [JsonProperty("quests")] public List<string> Quests = new();
    }

    [Serializable]
    public sealed class LootBagState
    {
        [JsonProperty("id")] public string Id;
        [JsonProperty("mapId")] public string MapId;
        [JsonProperty("x")] public float X;
        [JsonProperty("y")] public float Y;
        [JsonProperty("gold")] public int Gold;
        [JsonProperty("expiresIn")] public int ExpiresIn;
        [JsonProperty("items")] public List<string> Items = new();
    }

    [Serializable]
    public sealed class GameEvent
    {
        [JsonProperty("type")] public string Type;
        [JsonProperty("message")] public string Message;
    }

    [Serializable]
    public sealed class CharacterSummary
    {
        [JsonProperty("characterId")] public string CharacterId;
        [JsonProperty("name")] public string Name;
        [JsonProperty("faction")] public string Faction;
        [JsonProperty("job")] public string Job;
        [JsonProperty("gender")] public string Gender;
        [JsonProperty("level")] public int Level;
    }

    [Serializable]
    public sealed class CharacterListMessage
    {
        [JsonProperty("type")] public string Type;
        [JsonProperty("characters")] public List<CharacterSummary> Characters = new();
    }
}
