"""The three cooperating EcoCollect agents."""

from app.agents.bin_monitor_agent import BinMonitorAgent
from app.agents.route_truck_agent import RouteTruckAgent
from app.agents.scheduler_agent import SchedulerAgent

ALL_AGENT_CLASSES = (BinMonitorAgent, SchedulerAgent, RouteTruckAgent)

__all__ = ["BinMonitorAgent", "SchedulerAgent", "RouteTruckAgent", "ALL_AGENT_CLASSES"]
