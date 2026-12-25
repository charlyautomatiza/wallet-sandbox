import ScheduleTransferForm from "./ScheduleTransferForm"

export default async function ScheduleTransfer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ScheduleTransferForm id={id} />
}
