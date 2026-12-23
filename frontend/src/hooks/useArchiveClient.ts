import { useArchiveClientMutation, type Client } from '../clients/clientApi'
import { getErrorMessage } from '../store'
import { confirmAction, showError } from '../helpers/alerts'

/** Asks first, then archives. */
export function useArchiveClient() {
  const [archiveClient, { isLoading: isArchiving }] = useArchiveClientMutation()

  /** True when the client was archived. */
  const archive = async (client: Client): Promise<boolean> => {
    const confirmed = await confirmAction({
      title: 'Archive Client',
      message: `Are you sure you want to archive "${client.full_name}"? Archived clients are hidden from the active list but their history is preserved.`,
      confirmLabel: 'Archive Client',
    })
    if (!confirmed) {
      return false
    }

    try {
      await archiveClient(client.client_id).unwrap()

      return true
    } catch (error) {
      showError(getErrorMessage(error))

      return false
    }
  }

  return { archive, isArchiving }
}
