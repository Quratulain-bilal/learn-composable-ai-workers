/**
 * Governance: a worker's role contract, checked in code on every tool call
 * and every Workflow start. The model never decides what it may do.
 */

export type DataClass = "public" | "customer-financial" | "personal";

export interface RoleContract {
  workerId: string;
  /** Tools this worker may call. */
  tools: string[];
  /** Workflow / process names it may start. */
  processes: string[];
  /** Data classes it may touch. */
  dataClasses: DataClass[];
}

export class ContractViolation extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContractViolation";
  }
}

export function checkToolCall(
  contract: RoleContract,
  tool: string,
  dataClass: DataClass,
): void {
  if (!contract.tools.includes(tool)) {
    throw new ContractViolation(
      `tool '${tool}' is outside worker '${contract.workerId}' contract`,
    );
  }
  if (!contract.dataClasses.includes(dataClass)) {
    throw new ContractViolation(
      `data class '${dataClass}' is outside worker '${contract.workerId}' contract`,
    );
  }
}

export function checkProcessStart(contract: RoleContract, process: string): void {
  if (!contract.processes.includes(process)) {
    throw new ContractViolation(
      `process '${process}' is outside worker '${contract.workerId}' contract`,
    );
  }
}
